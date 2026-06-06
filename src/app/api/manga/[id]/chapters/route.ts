import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { handleApiError, NotFoundError } from "@/lib/utils/errors";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const manga = await prisma.manga.findUnique({ where: { id } });
    if (!manga) throw new NotFoundError("Manga", id);

    const chapters = await prisma.chapter.findMany({
      where: { mangaId: id },
      orderBy: { sortOrder: "asc" },
    });

    return NextResponse.json({ data: chapters });
  } catch (error) {
    return handleApiError(error);
  }
}
