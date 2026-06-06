import { prisma } from "@/lib/db";

export async function getRecommendations(
  mangaId: string,
  limit: number = 10
) {
  const manga = await prisma.manga.findUnique({
    where: { id: mangaId },
    include: { tags: true, authors: true },
  });

  if (!manga) return [];

  const tagIds = manga.tags.map((t) => t.tagId);
  const authorIds = manga.authors.map((a) => a.authorId);

  if (tagIds.length === 0 && authorIds.length === 0) return [];

  // Find manga with overlapping tags
  const related = await prisma.manga.findMany({
    where: {
      id: { not: mangaId },
      OR: [
        ...(tagIds.length > 0
          ? [{ tags: { some: { tagId: { in: tagIds } } } }]
          : []),
        ...(authorIds.length > 0
          ? [{ authors: { some: { authorId: { in: authorIds } } } }]
          : []),
      ],
    },
    include: {
      tags: { include: { tag: true } },
      _count: { select: { chapters: true } },
    },
    take: limit * 3,
  });

  // Score by overlap
  const scored = related.map((r) => {
    const sharedTags = r.tags.filter((t) => tagIds.includes(t.tagId)).length;
    const sharedAuthors = r.tags.filter((t) => authorIds.includes(t.tagId)).length;
    const score = sharedTags * 2 + sharedAuthors * 5;
    return { ...r, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit);
}
