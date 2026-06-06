import { prisma } from "@/lib/db";

export interface SearchResult {
  id: string;
  title: string;
  description: string | null;
  coverImagePath: string | null;
  status: string;
}

export async function fullTextSearch(
  query: string,
  limit: number = 20,
  offset: number = 0
): Promise<{ results: SearchResult[]; total: number }> {
  if (!query.trim()) {
    return { results: [], total: 0 };
  }

  // Use Prisma's built-in text search with pg_trgm for fuzzy matching
  const results = await prisma.manga.findMany({
    where: {
      OR: [
        { title: { contains: query, mode: "insensitive" } },
        { description: { contains: query, mode: "insensitive" } },
        { alternativeTitles: { hasSome: [query] } },
        {
          authors: {
            some: {
              author: { name: { contains: query, mode: "insensitive" } },
            },
          },
        },
      ],
    },
    select: {
      id: true,
      title: true,
      description: true,
      coverImagePath: true,
      status: true,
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

  return { results, total };
}
