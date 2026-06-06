"use client";

import { useQuery } from "@tanstack/react-query";
import { BarChart3, BookOpen, Heart } from "lucide-react";

export default function StatsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["user-stats"],
    queryFn: async () => {
      // Get first user for demo
      const usersRes = await fetch("/api/users/first/stats");
      if (!usersRes.ok) return null;
      return usersRes.json();
    },
  });

  if (isLoading) return <div className="text-gray-500">加载中...</div>;

  const stats = data?.data;

  return (
    <div className="max-w-4xl">
      <h2 className="text-2xl font-bold mb-6 flex items-center gap-3">
        <BarChart3 size={24} /> 阅读统计
      </h2>

      {!stats ? (
        <div className="text-center py-12 text-gray-600">暂无统计数据</div>
      ) : (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-8">
            <div className="border border-gray-800 rounded-xl p-4">
              <BookOpen size={20} className="text-blue-400 mb-2" />
              <p className="text-2xl font-bold">{stats.totalChaptersRead}</p>
              <p className="text-xs text-gray-500">已读章节</p>
            </div>
            <div className="border border-gray-800 rounded-xl p-4">
              <Heart size={20} className="text-red-400 mb-2" />
              <p className="text-2xl font-bold">{stats.totalFavorites}</p>
              <p className="text-xs text-gray-500">收藏作品</p>
            </div>
          </div>

          {/* Top Genres */}
          {stats.topGenres?.length > 0 && (
            <div className="mb-8">
              <h3 className="font-medium mb-3">最常阅读类型</h3>
              <div className="space-y-2">
                {stats.topGenres.map((g: { name: string; count: number }) => (
                  <div key={g.name} className="flex items-center gap-3">
                    <span className="text-sm w-24">{g.name}</span>
                    <div className="flex-1 h-2 bg-gray-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-600 rounded-full"
                        style={{
                          width: `${(g.count / (stats.topGenres[0]?.count || 1)) * 100}%`,
                        }}
                      />
                    </div>
                    <span className="text-xs text-gray-500">{g.count}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recent Activity */}
          {stats.recentActivity?.length > 0 && (
            <div>
              <h3 className="font-medium mb-3">最近活动</h3>
              <div className="space-y-2">
                {stats.recentActivity.map((a: { manga: { title: string }; chapter: { chapterNumber: number }; lastReadAt: string }, i: number) => (
                  <div key={i} className="flex items-center justify-between text-sm border-b border-gray-800 pb-2">
                    <span>{a.manga.title} - 第{a.chapter.chapterNumber}话</span>
                    <span className="text-xs text-gray-600">
                      {new Date(a.lastReadAt).toLocaleDateString("zh-CN")}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
