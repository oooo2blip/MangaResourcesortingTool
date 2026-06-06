import { prisma } from "@/lib/db";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getRecommendations } from "@/lib/recommendations/engine";
import { Recommendations } from "@/components/manga/recommendations";
import { MangaDetailClient } from "./client";

export default async function MangaDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const manga = await prisma.manga.findUnique({
    where: { id },
    include: {
      chapters: { orderBy: { sortOrder: "asc" } },
      tags: { include: { tag: true } },
      authors: { include: { author: true } },
      _count: { select: { favorites: true } },
    },
  });

  if (!manga) notFound();

  const recommendations = await getRecommendations(id, 10);

  const statusColors: Record<string, string> = {
    ONGOING: "bg-green-900/50 text-green-300",
    COMPLETED: "bg-blue-900/50 text-blue-300",
    HIATUS: "bg-yellow-900/50 text-yellow-300",
    CANCELLED: "bg-red-900/50 text-red-300",
    UNKNOWN: "bg-gray-900/50 text-gray-300",
  };

  return (
    <div className="max-w-5xl">
      <Link
        href="/"
        className="text-sm text-gray-500 hover:text-gray-300 mb-4 inline-block"
      >
        &larr; 返回列表
      </Link>

      <div className="flex gap-8 mt-4">
        {/* Cover */}
        <div className="w-64 shrink-0">
          <div className="aspect-[3/4] bg-gray-900 rounded-xl overflow-hidden border border-gray-800">
            {manga.coverImagePath ? (
              <img
                src={manga.coverImagePath}
                alt={manga.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-gray-600 text-6xl font-bold">
                {manga.title[0]}
              </div>
            )}
          </div>
        </div>

        {/* Info */}
        <div className="flex-1">
          <h1 className="text-3xl font-bold">{manga.title}</h1>
          {manga.alternativeTitles.length > 0 && (
            <p className="text-sm text-gray-500 mt-1">
              {manga.alternativeTitles.join(" / ")}
            </p>
          )}

          <div className="flex items-center gap-3 mt-4">
            <span className={`text-xs px-2.5 py-1 rounded-full ${statusColors[manga.status]}`}>
              {manga.status}
            </span>
            <span className="text-sm text-gray-500">
              {manga.chapters.length} 章节
            </span>
            <span className="text-sm text-gray-500">
              {manga._count.favorites} 收藏
            </span>
          </div>

          {manga.authors.length > 0 && (
            <div className="mt-4">
              <span className="text-sm text-gray-500">作者: </span>
              {manga.authors.map((a) => (
                <span key={a.id} className="text-sm mr-2">
                  {a.author.name}
                  <span className="text-gray-600 text-xs ml-1">({a.role})</span>
                </span>
              ))}
            </div>
          )}

          {manga.tags.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-4">
              {manga.tags.map((t) => (
                <span
                  key={t.id}
                  className="text-xs bg-gray-800 text-gray-300 px-2 py-1 rounded-full"
                >
                  {t.tag.name}
                </span>
              ))}
            </div>
          )}

          {manga.description && (
            <p className="text-sm text-gray-400 mt-4 leading-relaxed">
              {manga.description}
            </p>
          )}
        </div>
      </div>

      {/* Chapter list with reorder + split (client component) */}
      <MangaDetailClient
        mangaId={manga.id}
        chapters={manga.chapters.map((ch) => ({
          id: ch.id,
          chapterNumber: ch.chapterNumber,
          title: ch.title,
          pageCount: ch.pageCount,
          sortOrder: ch.sortOrder,
        }))}
      />

      {/* Recommendations */}
      <Recommendations recommendations={recommendations} />
    </div>
  );
}
