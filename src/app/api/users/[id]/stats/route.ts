import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { handleApiError, NotFoundError } from "@/lib/utils/errors";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const [totalRead, totalFavorites, recentProgress, genreStats] =
      await Promise.all([
        prisma.readingProgress.count({
          where: { userId: id, isCompleted: true },
        }),
        prisma.favorite.count({ where: { userId: id } }),
        prisma.readingProgress.findMany({
          where: { userId: id },
          orderBy: { lastReadAt: "desc" },
          take: 10,
          include: { manga: { select: { title: true } }, chapter: { select: { chapterNumber: true, title: true } } },
        }),
        prisma.$queryRaw<{ name: string; count: bigint }[]>`
          SELECT t.name, COUNT(*)::bigint as count
          FROM "ReadingProgress" rp
          JOIN "MangaTag" mt ON mt."mangaId" = rp."mangaId"
          JOIN "Tag" t ON t.id = mt."tagId"
          WHERE rp."userId" = ${id} AND rp."isCompleted" = true
          GROUP BY t.name
          ORDER BY count DESC
          LIMIT 10
        `,
      ]);

    return NextResponse.json({
      data: {
        totalChaptersRead: totalRead,
        totalFavorites,
        recentActivity: recentProgress,
        topGenres: genreStats.map((g) => ({
          name: g.name,
          count: Number(g.count),
        })),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
