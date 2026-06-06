"use client";

import { useQuery } from "@tanstack/react-query";
import { History } from "lucide-react";

export default function HistoryPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["history"],
    queryFn: async () => {
      const res = await fetch("/api/history?limit=50");
      return res.json();
    },
  });

  const snapshots = data?.data ?? [];

  const actionColors: Record<string, string> = {
    CREATE: "text-green-400",
    UPDATE: "text-blue-400",
    DELETE: "text-red-400",
  };

  if (isLoading) return <div className="text-gray-500">加载中...</div>;

  return (
    <div className="max-w-4xl">
      <h2 className="text-2xl font-bold mb-6 flex items-center gap-3">
        <History size={24} /> 操作历史
      </h2>

      <div className="space-y-2">
        {snapshots.length === 0 ? (
          <div className="text-center py-12 text-gray-600">暂无历史记录</div>
        ) : (
          snapshots.map((s: Record<string, unknown>) => (
            <div
              key={s.id as string}
              className="border border-gray-800 rounded-lg px-4 py-3 flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <span className={`text-xs font-mono font-medium ${actionColors[s.action as string] ?? "text-gray-400"}`}>
                  {s.action as string}
                </span>
                <span className="text-sm">{s.entityType as string}</span>
                <span className="text-xs text-gray-600 font-mono">
                  {(s.entityId as string).slice(0, 8)}...
                </span>
              </div>
              <span className="text-xs text-gray-600">
                {new Date(s.createdAt as string).toLocaleString("zh-CN")}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
