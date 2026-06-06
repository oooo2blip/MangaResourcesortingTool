import { Chapter, Manga } from "@prisma/client";
import { ScannedEntry } from "./scanner";

export interface ReconcileResult {
  newSeries: Map<string, ScannedEntry[]>;
  newChapters: ScannedEntry[];
  metadataChanges: Array<{
    entry: ScannedEntry;
    existing: Chapter;
    changes: Record<string, { old: unknown; new: unknown }>;
  }>;
  deletedFromDisk: Chapter[];
}

export interface ExistingData {
  manga: (Manga & { chapters: Chapter[] })[];
}

export function reconcile(
  entries: ScannedEntry[],
  existing: ExistingData
): ReconcileResult {
  const existingByPath = new Map<string, Chapter>();
  const existingByHash = new Map<string, Chapter>();
  const existingMangaByFolder = new Map<string, Manga & { chapters: Chapter[] }>();

  for (const manga of existing.manga) {
    if (manga.folderPath) {
      existingMangaByFolder.set(manga.folderPath, manga);
    }
    for (const chapter of manga.chapters) {
      existingByPath.set(chapter.filePath, chapter);
      if (chapter.fileHash) {
        existingByHash.set(chapter.fileHash, chapter);
      }
    }
  }

  const scannedPaths = new Set(entries.map((e) => e.path));
  const newSeriesMap = new Map<string, ScannedEntry[]>();
  const newChapters: ScannedEntry[] = [];
  const metadataChanges: ReconcileResult["metadataChanges"] = [];

  for (const entry of entries) {
    const existingChapter =
      existingByPath.get(entry.path) ?? existingByHash.get(entry.fileHash);

    if (existingChapter) {
      // Check for metadata changes
      const changes: Record<string, { old: unknown; new: unknown }> = {};

      if (existingChapter.pageCount !== entry.pageCount) {
        changes.pageCount = {
          old: existingChapter.pageCount,
          new: entry.pageCount,
        };
      }
      if (
        existingChapter.fileHash &&
        existingChapter.fileHash !== entry.fileHash
      ) {
        changes.fileHash = {
          old: existingChapter.fileHash,
          new: entry.fileHash,
        };
      }
      if (existingChapter.filePath !== entry.path) {
        changes.filePath = { old: existingChapter.filePath, new: entry.path };
      }

      if (Object.keys(changes).length > 0) {
        metadataChanges.push({ entry, existing: existingChapter, changes });
      }
    } else {
      // Check if series exists
      const seriesManga = [...existingMangaByFolder.values()].find(
        (m) =>
          m.folderPath &&
          entry.path.startsWith(m.folderPath)
      );

      if (seriesManga) {
        newChapters.push(entry);
      } else {
        const existing = newSeriesMap.get(entry.seriesName);
        if (existing) {
          existing.push(entry);
        } else {
          newSeriesMap.set(entry.seriesName, [entry]);
        }
      }
    }
  }

  // Find chapters deleted from disk
  const deletedFromDisk: Chapter[] = [];
  for (const manga of existing.manga) {
    for (const chapter of manga.chapters) {
      if (!scannedPaths.has(chapter.filePath)) {
        deletedFromDisk.push(chapter);
      }
    }
  }

  return {
    newSeries: newSeriesMap,
    newChapters,
    metadataChanges,
    deletedFromDisk,
  };
}
