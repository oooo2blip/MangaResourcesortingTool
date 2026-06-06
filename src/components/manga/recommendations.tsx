import Link from "next/link";

interface RecommendedManga {
  id: string;
  title: string;
  coverImagePath: string | null;
  status: string;
  score: number;
  tags: Array<{ tag: { name: string } }>;
  _count: { chapters: number };
}

interface RecommendationsProps {
  recommendations: RecommendedManga[];
}

export function Recommendations({ recommendations }: RecommendationsProps) {
  if (recommendations.length === 0) return null;

  return (
    <div className="mt-10">
      <h2 className="text-xl font-bold mb-4">相关推荐</h2>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
        {recommendations.map((m) => (
          <Link
            key={m.id}
            href={`/manga/${m.id}`}
            className="group block rounded-lg border border-gray-800 overflow-hidden hover:border-gray-600 transition-colors"
          >
            <div className="aspect-[3/4] bg-gray-900 relative">
              {m.coverImagePath ? (
                <img
                  src={m.coverImagePath}
                  alt={m.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-700 text-2xl font-bold">
                  {m.title[0]}
                </div>
              )}
            </div>
            <div className="p-2">
              <p className="text-xs font-medium truncate group-hover:text-white transition-colors">
                {m.title}
              </p>
              <p className="text-xs text-gray-600 mt-0.5">
                {m._count.chapters} 章节
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
