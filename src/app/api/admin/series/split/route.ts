import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { handleApiError } from "@/lib/utils/errors";
import { recordSnapshot } from "@/lib/history/snapshot";
import { z } from "zod";

const splitSchema = z.object({
  mangaId: z.string().min(1),
  chapterIds: z.array(z.string().min(1)).min(1),
  newTitle: z.string().min(1),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { mangaId, chapterIds, newTitle } = splitSchema.parse(body);

    const result = await prisma.$transaction(async (tx) => {
      const source = await tx.manga.findUniqueOrThrow({
        where: { id: mangaId },
        include: { tags: true, authors: true },
      });

      // Create new series
      const newManga = await tx.manga.create({
        data: {
          title: newTitle,
          status: source.status,
          tags: {
            create: source.tags.map((t) => ({ tagId: t.tagId })),
          },
          authors: {
            create: source.authors.map((a) => ({
              authorId: a.authorId,
              role: a.role,
            })),
          },
        },
      });

      // Move selected chapters
      for (let i = 0; i < chapterIds.length; i++) {
        await tx.chapter.update({
          where: { id: chapterIds[i] },
          data: { mangaId: newManga.id, sortOrder: i },
        });
      }

      // Migrate reading progress for moved chapters
      await tx.readingProgress.updateMany({
        where: { chapterId: { in: chapterIds } },
        data: { mangaId: newManga.id },
      });

      return { newMangaId: newManga.id, movedChapters: chapterIds.length };
    });

    await recordSnapshot({
      entityType: "Manga",
      entityId: result.newMangaId,
      action: "CREATE",
      changes: {
        split: { old: { sourceMangaId: mangaId }, new: { newTitle, chapterCount: result.movedChapters } },
      },
      mangaId: result.newMangaId,
    });

    return NextResponse.json({ data: result }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
