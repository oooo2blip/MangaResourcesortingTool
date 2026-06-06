import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { updateMangaSchema } from "@/lib/validators/manga";
import { handleApiError, NotFoundError } from "@/lib/utils/errors";
import { recordSnapshot, diffObjects } from "@/lib/history/snapshot";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const manga = await prisma.manga.findUnique({
      where: { id },
      include: {
        chapters: { orderBy: { sortOrder: "asc" } },
        tags: { include: { tag: true } },
        authors: { include: { author: true } },
        _count: { select: { chapters: true, favorites: true } },
      },
    });

    if (!manga) throw new NotFoundError("Manga", id);

    return NextResponse.json({ data: manga });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const input = updateMangaSchema.parse(body);

    const existing = await prisma.manga.findUnique({ where: { id } });
    if (!existing) throw new NotFoundError("Manga", id);

    const { tagIds, authorIds, ...updateData } = input;

    const manga = await prisma.$transaction(async (tx) => {
      if (tagIds) {
        await tx.mangaTag.deleteMany({ where: { mangaId: id } });
        await tx.mangaTag.createMany({
          data: tagIds.map((tagId) => ({ mangaId: id, tagId })),
        });
      }

      if (authorIds) {
        await tx.mangaAuthor.deleteMany({ where: { mangaId: id } });
        await tx.mangaAuthor.createMany({
          data: authorIds.map((authorId) => ({
            mangaId: id,
            authorId,
            role: "BOTH" as const,
          })),
        });
      }

      return tx.manga.update({
        where: { id },
        data: updateData,
        include: {
          tags: { include: { tag: true } },
          authors: { include: { author: true } },
          chapters: { orderBy: { sortOrder: "asc" } },
        },
      });
    });

    const changes = diffObjects(
      existing as unknown as Record<string, unknown>,
      manga as unknown as Record<string, unknown>,
      Object.keys(updateData)
    );

    if (Object.keys(changes).length > 0) {
      await recordSnapshot({
        entityType: "Manga",
        entityId: id,
        action: "UPDATE",
        changes,
        mangaId: id,
      });
    }

    return NextResponse.json({ data: manga });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const existing = await prisma.manga.findUnique({ where: { id } });
    if (!existing) throw new NotFoundError("Manga", id);

    await prisma.manga.delete({ where: { id } });

    await recordSnapshot({
      entityType: "Manga",
      entityId: id,
      action: "DELETE",
      changes: { deleted: { old: existing, new: null } },
      mangaId: id,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
