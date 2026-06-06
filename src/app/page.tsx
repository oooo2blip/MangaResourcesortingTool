import { prisma } from "@/lib/db";
import { MangaGrid } from "@/components/manga/manga-grid";
import { mangaListQuerySchema } from "@/lib/validators/manga";
import Link from "next/link";

interface SearchParams {
  page?: string;
  search?: string;
  status?: string;
  sortBy?: string;
  sortOrder?: string;
}

export default async function BrowsePage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const query = mangaListQuerySchema.parse(params);

  const where: Record<string, unknown> = {};
  if (query.status) where.status = query.status;
  if (query.search) {
    where.OR = [
      { title: { contains: query.search, mode: "insensitive" } },
      { description: { contains: query.search, mode: "insensitive" } },
    ];
  }

  const [manga, total] = await Promise.all([
    prisma.manga.findMany({
      where,
      include: {
        _count: { select: { chapters: true } },
        tags: { include: { tag: true } },
      },
      orderBy: { [query.sortBy]: query.sortOrder },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.manga.count({ where }),
  ]);

  const totalPages = Math.ceil(total / query.limit);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold">漫画库</h2>
          <p className="text-sm text-gray-500 mt-1">共 {total} 部作品</p>
        </div>
        <div className="flex items-center gap-3">
          <a
            href="/api/admin/export?format=json"
            target="_blank"
            className="text-xs px-3 py-1.5 rounded-lg border border-gray-700 text-gray-400 hover:border-gray-500 hover:text-white transition-colors"
          >
            导出 JSON
          </a>
          <a
            href="/api/admin/export?format=csv"
            target="_blank"
            className="text-xs px-3 py-1.5 rounded-lg border border-gray-700 text-gray-400 hover:border-gray-500 hover:text-white transition-colors"
          >
            导出 CSV
          </a>
        </div>
      </div>

      <div className="flex gap-2 mb-4">
        {["ONGOING", "COMPLETED", "HIATUS"].map((s) => (
          <Link
            key={s}
            href={`/?status=${s}`}
            className={`text-xs px-3 py-1.5 rounded-full border ${
              query.status === s
                ? "border-white/30 text-white"
                : "border-gray-700 text-gray-400 hover:border-gray-500"
            }`}
          >
            {s}
          </Link>
        ))}
        <Link
          href="/"
          className={`text-xs px-3 py-1.5 rounded-full border ${
            !query.status
              ? "border-white/30 text-white"
              : "border-gray-700 text-gray-400 hover:border-gray-500"
          }`}
        >
          全部
        </Link>
      </div>

      <MangaGrid manga={manga} />

      {totalPages > 1 && (
        <div className="flex justify-center gap-2 mt-8">
          {query.page > 1 && (
            <Link
              href={`/?page=${query.page - 1}${query.search ? `&search=${query.search}` : ""}${query.status ? `&status=${query.status}` : ""}`}
              className="px-4 py-2 rounded-lg border border-gray-700 text-sm hover:border-gray-500"
            >
              上一页
            </Link>
          )}
          <span className="px-4 py-2 text-sm text-gray-500">
            {query.page} / {totalPages}
          </span>
          {query.page < totalPages && (
            <Link
              href={`/?page=${query.page + 1}${query.search ? `&search=${query.search}` : ""}${query.status ? `&status=${query.status}` : ""}`}
              className="px-4 py-2 rounded-lg border border-gray-700 text-sm hover:border-gray-500"
            >
              下一页
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
