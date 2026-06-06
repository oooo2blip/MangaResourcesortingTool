import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { createMangaSchema, mangaListQuerySchema } from "@/lib/validators/manga";
import { handleApiError } from "@/lib/utils/errors";
import { recordSnapshot } from "@/lib/history/snapshot";

export async function GET(request: NextRequest) {
  try {
    const searchParams = Object.fromEntries(request.nextUrl.searchParams);
    const query = mangaListQuerySchema.parse(searchParams);

    const where: Record<string, unknown> = {};
    if (query.status) where.status = query.status;
    if (query.authorId) {
      where.authors = { some: { authorId: query.authorId } };
    }
    if (query.tagIds) {
      const tagIdList = query.tagIds.split(",").filter(Boolean);
      if (tagIdList.length > 0) {
        where.tags = { some: { tagId: { in: tagIdList } } };
      }
    }
    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: "insensitive" } },
        { description: { contains: query.search, mode: "insensitive" } },
      ];
    }

    const [data, total] = await Promise.all([
      prisma.manga.findMany({
        where,
        include: {
          _count: { select: { chapters: true } },
          tags: { include: { tag: true } },
          authors: { include: { author: true } },
        },
        orderBy: { [query.sortBy]: query.sortOrder },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      prisma.manga.count({ where }),
    ]);

    return NextResponse.json({
      data,
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const input = createMangaSchema.parse(body);

    const manga = await prisma.manga.create({
      data: {
        title: input.title,
        alternativeTitles: input.alternativeTitles,
        description: input.description,
        status: input.status ?? "UNKNOWN",
        coverImagePath: input.coverImagePath,
        folderPath: input.folderPath,
        ...(input.tagIds && {
          tags: {
            create: input.tagIds.map((tagId) => ({ tagId })),
          },
        }),
        ...(input.authorIds && {
          authors: {
            create: input.authorIds.map((authorId) => ({
              authorId,
              role: "BOTH" as const,
            })),
          },
        }),
      },
      include: {
        tags: { include: { tag: true } },
        authors: { include: { author: true } },
      },
    });

    await recordSnapshot({
      entityType: "Manga",
      entityId: manga.id,
      action: "CREATE",
      changes: { created: { old: null, new: input } },
      mangaId: manga.id,
    });

    return NextResponse.json({ data: manga }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
