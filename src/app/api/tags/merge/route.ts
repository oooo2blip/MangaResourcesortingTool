import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { handleApiError } from "@/lib/utils/errors";
import { recordSnapshot } from "@/lib/history/snapshot";
import { z } from "zod";

const mergeSchema = z.object({
  sourceTagId: z.string().min(1),
  targetTagId: z.string().min(1),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { sourceTagId, targetTagId } = mergeSchema.parse(body);

    if (sourceTagId === targetTagId) {
      return NextResponse.json(
        { error: "Cannot merge a tag into itself" },
        { status: 400 }
      );
    }

    const [source, target] = await Promise.all([
      prisma.tag.findUnique({ where: { id: sourceTagId } }),
      prisma.tag.findUnique({ where: { id: targetTagId } }),
    ]);

    if (!source || !target) {
      return NextResponse.json(
        { error: "Source or target tag not found" },
        { status: 404 }
      );
    }

    await prisma.$transaction(async (tx) => {
      // Get all manga associated with source tag
      const sourceMangaTags = await tx.mangaTag.findMany({
        where: { tagId: sourceTagId },
      });

      // For each, add target tag if not already present
      for (const mt of sourceMangaTags) {
        const existing = await tx.mangaTag.findUnique({
          where: { mangaId_tagId: { mangaId: mt.mangaId, tagId: targetTagId } },
        });
        if (!existing) {
          await tx.mangaTag.create({
            data: { mangaId: mt.mangaId, tagId: targetTagId },
          });
        }
      }

      // Delete all references to source tag and the tag itself
      await tx.mangaTag.deleteMany({ where: { tagId: sourceTagId } });
      await tx.tag.delete({ where: { id: sourceTagId } });
    });

    await recordSnapshot({
      entityType: "Tag",
      entityId: sourceTagId,
      action: "DELETE",
      changes: {
        merged: { old: source.name, new: target.name },
      },
    });

    return NextResponse.json({
      data: { message: `Tag "${source.name}" merged into "${target.name}"` },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
