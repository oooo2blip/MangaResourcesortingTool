import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { handleApiError } from "@/lib/utils/errors";
import { recordSnapshot } from "@/lib/history/snapshot";
import { z } from "zod";

const mergeSchema = z.object({
  sourceId: z.string().min(1),
  targetId: z.string().min(1),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { sourceId, targetId } = mergeSchema.parse(body);

    if (sourceId === targetId) {
      return NextResponse.json(
        { error: "Cannot merge a series into itself" },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const source = await tx.manga.findUniqueOrThrow({
        where: { id: sourceId },
        include: { chapters: true, tags: true, authors: true },
      });
      const target = await tx.manga.findUniqueOrThrow({
        where: { id: targetId },
        include: { chapters: true },
      });

      // Move chapters, offset sort order
      const maxSort = await tx.chapter.aggregate({
        where: { mangaId: targetId },
        _max: { sortOrder: true },
      });
      const offset = (maxSort._max.sortOrder ?? 0) + 1;

      for (let i = 0; i < source.chapters.length; i++) {
        const chapter = source.chapters[i];
        await tx.chapter.update({
          where: { id: chapter.id },
          data: { mangaId: targetId, sortOrder: offset + i },
        });
      }

      // Merge tags
      for (const mt of source.tags) {
        const exists = await tx.mangaTag.findUnique({
          where: { mangaId_tagId: { mangaId: targetId, tagId: mt.tagId } },
        });
        if (!exists) {
          await tx.mangaTag.create({
            data: { mangaId: targetId, tagId: mt.tagId },
          });
        }
      }

      // Merge authors
      for (const ma of source.authors) {
        const exists = await tx.mangaAuthor.findFirst({
          where: { mangaId: targetId, authorId: ma.authorId },
        });
        if (!exists) {
          await tx.mangaAuthor.create({
            data: { mangaId: targetId, authorId: ma.authorId, role: ma.role },
          });
        }
      }

      // Migrate reading progress
      await tx.readingProgress.updateMany({
        where: { mangaId: sourceId },
        data: { mangaId: targetId },
      });

      // Migrate favorites
      const sourceFavs = await tx.favorite.findMany({
        where: { mangaId: sourceId },
      });
      for (const fav of sourceFavs) {
        const exists = await tx.favorite.findUnique({
          where: { userId_mangaId: { userId: fav.userId, mangaId: targetId } },
        });
        if (!exists) {
          await tx.favorite.update({
            where: { id: fav.id },
            data: { mangaId: targetId },
          });
        } else {
          await tx.favorite.delete({ where: { id: fav.id } });
        }
      }

      // Delete source
      await tx.manga.delete({ where: { id: sourceId } });

      return { source: source.title, target: target.title, movedChapters: source.chapters.length };
    });

    await recordSnapshot({
      entityType: "Manga",
      entityId: targetId,
      action: "UPDATE",
      changes: {
        merge: { old: { sourceId, sourceTitle: result.source }, new: { merged: true, chaptersAdded: result.movedChapters } },
      },
      mangaId: targetId,
    });

    return NextResponse.json({ data: result });
  } catch (error) {
    return handleApiError(error);
  }
}
