import { prisma } from "@/lib/db";
import { MangaGrid } from "@/components/manga/manga-grid";

export default async function FavoritesPage() {
  // For now, use the first user (simplified, would use auth in production)
  const user = await prisma.user.findFirst();

  if (!user) {
    return (
      <div className="text-center py-12 text-gray-600">
        <p>请先创建用户</p>
      </div>
    );
  }

  const favorites = await prisma.favorite.findMany({
    where: { userId: user.id },
    include: {
      manga: {
        include: {
          _count: { select: { chapters: true } },
          tags: { include: { tag: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const manga = favorites.map((f) => f.manga);

  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">我的收藏</h2>
      <MangaGrid manga={manga} />
    </div>
  );
}
