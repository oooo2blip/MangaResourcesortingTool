"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Upload, FolderOpen, Loader2 } from "lucide-react";

export default function ImportPage() {
  const [sourcePath, setSourcePath] = useState("");
  const queryClient = useQueryClient();

  const { data: jobsData } = useQuery({
    queryKey: ["import-jobs"],
    queryFn: async () => {
      const res = await fetch("/api/import");
      return res.json();
    },
    refetchInterval: 5000,
  });

  const startImport = useMutation({
    mutationFn: async (path: string) => {
      const res = await fetch("/api/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sourcePath: path }),
      });
      if (!res.ok) throw new Error("Import failed");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["import-jobs"] });
      setSourcePath("");
    },
  });

  const jobs = jobsData?.data ?? [];

  const statusColors: Record<string, string> = {
    PENDING: "text-gray-400",
    SCANNING: "text-yellow-400",
    PROCESSING: "text-blue-400",
    COMPLETED: "text-green-400",
    FAILED: "text-red-400",
  };

  return (
    <div className="max-w-4xl">
      <h2 className="text-2xl font-bold mb-6">资源导入</h2>

      {/* Import Form */}
      <div className="border border-gray-800 rounded-xl p-6 mb-8">
        <div className="flex items-center gap-3 mb-4">
          <FolderOpen size={20} className="text-gray-400" />
          <h3 className="font-medium">从本地文件夹导入</h3>
        </div>
        <div className="flex gap-3">
          <input
            type="text"
            value={sourcePath}
            onChange={(e) => setSourcePath(e.target.value)}
            placeholder="输入漫画文件夹路径，如 /path/to/manga"
            className="flex-1 bg-gray-900 border border-gray-700 rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-gray-500"
          />
          <button
            onClick={() => startImport.mutate(sourcePath)}
            disabled={!sourcePath.trim() || startImport.isPending}
            className="flex items-center gap-2 px-4 py-2 bg-white text-black rounded-lg text-sm font-medium hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {startImport.isPending ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Upload size={16} />
            )}
            开始导入
          </button>
        </div>
        <p className="text-xs text-gray-600 mt-2">
          文件夹结构应为: 根目录/作品名/章节文件夹/图片文件
        </p>
      </div>

      {/* Import Jobs List */}
      <h3 className="font-medium mb-4">导入历史</h3>
      <div className="border border-gray-800 rounded-xl overflow-hidden">
        {jobs.length === 0 ? (
          <div className="py-8 text-center text-gray-600 text-sm">
            暂无导入记录
          </div>
        ) : (
          jobs.map((job: Record<string, unknown>) => (
            <div
              key={job.id as string}
              className="flex items-center justify-between px-4 py-3 border-b border-gray-800 last:border-0"
            >
              <div>
                <p className="text-sm font-mono">{job.sourcePath as string}</p>
                <p className="text-xs text-gray-600 mt-0.5">
                  {new Date(job.createdAt as string).toLocaleString("zh-CN")}
                </p>
              </div>
              <div className="flex items-center gap-4">
                <span className="text-xs text-gray-500">
                  {job.processedItems as number}/{job.totalItems as number}
                </span>
                <span className={`text-xs font-medium ${statusColors[job.status as string] ?? "text-gray-400"}`}>
                  {job.status as string}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
