"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, CheckCircle, XCircle } from "lucide-react";

export default function PendingPage() {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["pending-records"],
    queryFn: async () => {
      const res = await fetch("/api/pending?status=OPEN");
      return res.json();
    },
  });

  const resolve = useMutation({
    mutationFn: async ({ id, action }: { id: string; action: "resolve" | "dismiss" }) => {
      const res = await fetch(`/api/pending/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pending-records"] });
    },
  });

  const records = data?.data ?? [];

  const typeIcons: Record<string, string> = {
    DUPLICATE: "text-yellow-400",
    MISSING_CHAPTER: "text-blue-400",
    METADATA_CHANGE: "text-purple-400",
    UNMATCHED_FOLDER: "text-orange-400",
    NAMING_CONFLICT: "text-red-400",
  };

  if (isLoading) {
    return <div className="text-gray-500">加载中...</div>;
  }

  return (
    <div className="max-w-4xl">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold">待处理记录</h2>
        <span className="text-sm text-gray-500">{data?.meta?.total ?? 0} 条待处理</span>
      </div>

      <div className="space-y-3">
        {records.length === 0 ? (
          <div className="text-center py-12 text-gray-600">
            <CheckCircle size={40} className="mx-auto mb-3 text-green-800" />
            <p>没有待处理的记录</p>
          </div>
        ) : (
          records.map((record: Record<string, unknown>) => (
            <div
              key={record.id as string}
              className="border border-gray-800 rounded-xl p-4"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-3">
                  <AlertCircle
                    size={18}
                    className={`mt-0.5 ${typeIcons[record.type as string] ?? "text-gray-400"}`}
                  />
                  <div>
                    <p className="text-sm font-medium">{String(record.title)}</p>
                    {record.description ? (
                      <p className="text-xs text-gray-500 mt-1 font-mono whitespace-pre-wrap">
                        {String(record.description)}
                      </p>
                    ) : null}
                    <div className="flex items-center gap-2 mt-2">
                      <span className="text-xs bg-gray-800 px-2 py-0.5 rounded text-gray-400">
                        {String(record.type)}
                      </span>
                      <span className="text-xs text-gray-600">
                        {new Date(record.createdAt as string).toLocaleString("zh-CN")}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex gap-2 shrink-0">
                  <button
                    onClick={() => resolve.mutate({ id: record.id as string, action: "resolve" })}
                    className="text-xs px-3 py-1.5 rounded-lg bg-green-900/30 text-green-400 hover:bg-green-900/50"
                  >
                    解决
                  </button>
                  <button
                    onClick={() => resolve.mutate({ id: record.id as string, action: "dismiss" })}
                    className="text-xs px-3 py-1.5 rounded-lg bg-gray-800 text-gray-400 hover:bg-gray-700"
                  >
                    忽略
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
