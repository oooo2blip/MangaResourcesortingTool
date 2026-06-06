import Link from "next/link";

interface MangaCardProps {
  id: string;
  title: string;
  coverImagePath?: string | null;
  status: string;
  chapterCount: number;
  tags: Array<{ tag: { name: string } }>;
}

export function MangaCard({
  id,
  title,
  coverImagePath,
  status,
  chapterCount,
  tags,
}: MangaCardProps) {
  const statusColors: Record<string, string> = {
    ONGOING: "bg-green-900/50 text-green-300",
    COMPLETED: "bg-blue-900/50 text-blue-300",
    HIATUS: "bg-yellow-900/50 text-yellow-300",
    CANCELLED: "bg-red-900/50 text-red-300",
    UNKNOWN: "bg-gray-900/50 text-gray-300",
  };

  return (
    <Link
      href={`/manga/${id}`}
      className="group block rounded-xl border border-gray-800 overflow-hidden hover:border-gray-600 transition-colors"
    >
      <div className="aspect-[3/4] bg-gray-900 relative">
        {coverImagePath ? (
          <img
            src={coverImagePath}
            alt={title}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-600 text-4xl font-bold">
            {title[0]}
          </div>
        )}
        <div className="absolute top-2 right-2">
          <span
            className={`text-xs px-2 py-0.5 rounded-full ${statusColors[status] ?? statusColors.UNKNOWN}`}
          >
            {status}
          </span>
        </div>
      </div>
      <div className="p-3">
        <h3 className="font-medium text-sm truncate group-hover:text-white transition-colors">
          {title}
        </h3>
        <p className="text-xs text-gray-500 mt-1">{chapterCount} 章节</p>
        {tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-2">
            {tags.slice(0, 3).map((t) => (
              <span
                key={t.tag.name}
                className="text-xs bg-gray-800 text-gray-400 px-1.5 py-0.5 rounded"
              >
                {t.tag.name}
              </span>
            ))}
          </div>
        )}
      </div>
    </Link>
  );
}
