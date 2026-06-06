import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { handleApiError } from "@/lib/utils/errors";
import { reorderChaptersSchema } from "@/lib/validators/chapter";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { mangaId, chapters } = reorderChaptersSchema.parse(body);

    await prisma.$transaction(
      chapters.map((ch) =>
        prisma.chapter.update({
          where: { id: ch.id },
          data: { sortOrder: ch.sortOrder },
        })
      )
    );

    const updated = await prisma.chapter.findMany({
      where: { mangaId },
      orderBy: { sortOrder: "asc" },
    });

    return NextResponse.json({ data: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
