import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { handleApiError } from "@/lib/utils/errors";

export async function GET(request: NextRequest) {
  try {
    const query = request.nextUrl.searchParams.get("q") ?? "";
    const limit = Math.min(
      Number(request.nextUrl.searchParams.get("limit") ?? "20"),
      100
    );
    const offset = Number(request.nextUrl.searchParams.get("offset") ?? "0");

    if (!query.trim()) {
      return NextResponse.json({ data: [], meta: { total: 0 } });
    }

    const results = await prisma.manga.findMany({
      where: {
        OR: [
          { title: { contains: query, mode: "insensitive" } },
          { description: { contains: query, mode: "insensitive" } },
          { alternativeTitles: { hasSome: [query] } },
        ],
      },
      include: {
        _count: { select: { chapters: true } },
        tags: { include: { tag: true } },
      },
      take: limit,
      skip: offset,
      orderBy: { updatedAt: "desc" },
    });

    const total = await prisma.manga.count({
      where: {
        OR: [
          { title: { contains: query, mode: "insensitive" } },
          { description: { contains: query, mode: "insensitive" } },
          { alternativeTitles: { hasSome: [query] } },
        ],
      },
    });

    return NextResponse.json({ data: results, meta: { total } });
  } catch (error) {
    return handleApiError(error);
  }
}
