import { prisma } from "@/lib/db";
import { scanDirectory, ScannedEntry } from "./scanner";
import { detect } from "./detector";
import { reconcile, ExistingData } from "./reconciler";
import { ImportJobStatus, PendingRecordType } from "@prisma/client";

export async function processImportJob(jobId: string): Promise<void> {
  const job = await prisma.importJob.findUniqueOrThrow({
    where: { id: jobId },
  });

  try {
    // 1. Scanning
    await updateJobStatus(jobId, "SCANNING");
    const entries = await scanDirectory(job.sourcePath);

    await prisma.importJob.update({
      where: { id: jobId },
      data: { totalItems: entries.length, startedAt: new Date() },
    });

    // 2. Detection
    const { duplicates, missingChapters } = detect(entries);

    // Create pending records for duplicates
    for (const dup of duplicates) {
      await prisma.pendingRecord.create({
        data: {
          jobId,
          type: "DUPLICATE",
          severity: "WARNING",
          title: `Duplicate content detected (${dup.entries.length} copies)`,
          description: dup.entries.map((e) => e.path).join("\n"),
          data: {
            hash: dup.hash,
            paths: dup.entries.map((e) => e.path),
            seriesNames: dup.entries.map((e) => e.seriesName),
          },
        },
      });
    }

    // Create pending records for missing chapters
    for (const gap of missingChapters) {
      await prisma.pendingRecord.create({
        data: {
          jobId,
          type: "MISSING_CHAPTER",
          severity: "INFO",
          title: `Missing chapters in "${gap.seriesName}": ${gap.gaps.join(", ")}`,
          description: `Existing: ${gap.existingNumbers.join(", ")}. Missing: ${gap.gaps.join(", ")}`,
          data: {
            seriesName: gap.seriesName,
            gaps: gap.gaps,
            existingNumbers: gap.existingNumbers,
          },
        },
      });
    }

    // 3. Reconciliation
    await updateJobStatus(jobId, "PROCESSING");

    const existingManga = await prisma.manga.findMany({
      include: { chapters: true },
    });
    const existingData: ExistingData = { manga: existingManga };
    const reconciled = reconcile(entries, existingData);

    // 4. Process new series
    let processed = 0;

    for (const [seriesName, seriesEntries] of reconciled.newSeries) {
      await prisma.$transaction(async (tx) => {
        const manga = await tx.manga.create({
          data: {
            title: seriesName,
            folderPath: seriesEntries[0].path.split("/").slice(0, -1).join("/"),
            status: "UNKNOWN",
          },
        });

        for (let i = 0; i < seriesEntries.length; i++) {
          const entry = seriesEntries[i];
          await tx.chapter.create({
            data: {
              mangaId: manga.id,
              chapterNumber: entry.chapterNumber ?? i + 1,
              filePath: entry.path,
              fileHash: entry.fileHash,
              pageCount: entry.pageCount,
              sortOrder: i,
              importStatus: "IMPORTED",
            },
          });

          await tx.importJobItem.create({
            data: {
              jobId,
              filePath: entry.path,
              status: "COMPLETED",
            },
          });
        }
      });

      processed += seriesEntries.length;
      await prisma.importJob.update({
        where: { id: jobId },
        data: { processedItems: processed },
      });
    }

    // 5. Process new chapters for existing series
    for (const entry of reconciled.newChapters) {
      const manga = existingManga.find(
        (m) => m.folderPath && entry.path.startsWith(m.folderPath)
      );
      if (!manga) continue;

      const maxSort = await prisma.chapter.aggregate({
        where: { mangaId: manga.id },
        _max: { sortOrder: true },
      });

      await prisma.chapter.create({
        data: {
          mangaId: manga.id,
          chapterNumber: entry.chapterNumber ?? (maxSort._max.sortOrder ?? 0) + 1,
          filePath: entry.path,
          fileHash: entry.fileHash,
          pageCount: entry.pageCount,
          sortOrder: (maxSort._max.sortOrder ?? 0) + 1,
          importStatus: "IMPORTED",
        },
      });

      await prisma.importJobItem.create({
        data: { jobId, filePath: entry.path, status: "COMPLETED" },
      });

      processed++;
      if (processed % 10 === 0) {
        await prisma.importJob.update({
          where: { id: jobId },
          data: { processedItems: processed },
        });
      }
    }

    // 6. Record metadata changes as pending
    for (const change of reconciled.metadataChanges) {
      await prisma.pendingRecord.create({
        data: {
          jobId,
          type: "METADATA_CHANGE",
          severity: "INFO",
          title: `Metadata changed for chapter at "${change.entry.path}"`,
          data: {
            chapterId: change.existing.id,
            path: change.entry.path,
            changes: JSON.parse(JSON.stringify(change.changes)),
          },
        },
      });
    }

    // 7. Complete
    await prisma.importJob.update({
      where: { id: jobId },
      data: {
        status: "COMPLETED",
        processedItems: processed,
        completedAt: new Date(),
      },
    });
  } catch (error) {
    await prisma.importJob.update({
      where: { id: jobId },
      data: {
        status: "FAILED",
        metadata: { error: error instanceof Error ? error.message : "Unknown error" },
      },
    });
    throw error;
  }
}

async function updateJobStatus(
  jobId: string,
  status: ImportJobStatus
): Promise<void> {
  await prisma.importJob.update({
    where: { id: jobId },
    data: { status },
  });
}
