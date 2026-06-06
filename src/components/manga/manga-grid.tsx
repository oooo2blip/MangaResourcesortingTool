import { MangaCard } from "./manga-card";

interface MangaGridProps {
  manga: Array<{
    id: string;
    title: string;
    coverImagePath: string | null;
    status: string;
    _count: { chapters: number };
    tags: Array<{ tag: { name: string } }>;
  }>;
}

export function MangaGrid({ manga }: MangaGridProps) {
  if (manga.length === 0) {
    return (
      <div className="text-center py-20 text-gray-500">
        <p className="text-lg">暂无漫画</p>
        <p className="text-sm mt-2">通过导入功能添加漫画资源</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
      {manga.map((m) => (
        <MangaCard
          key={m.id}
          id={m.id}
          title={m.title}
          coverImagePath={m.coverImagePath}
          status={m.status}
          chapterCount={m._count.chapters}
          tags={m.tags}
        />
      ))}
    </div>
  );
}
