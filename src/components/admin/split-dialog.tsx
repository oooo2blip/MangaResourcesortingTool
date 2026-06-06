"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Scissors, Loader2 } from "lucide-react";

interface Chapter {
  id: string;
  chapterNumber: number;
  title: string | null;
}

interface SplitDialogProps {
  mangaId: string;
  chapters: Chapter[];
  onSuccess: () => void;
}

export function SplitDialog({ mangaId, chapters, onSuccess }: SplitDialogProps) {
  const [open, setOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const split = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/admin/series/split", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mangaId,
          chapterIds: [...selectedIds],
          newTitle,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error ?? "Split failed");
      }
      return res.json();
    },
    onSuccess: () => {
      setOpen(false);
      setNewTitle("");
      setSelectedIds(new Set());
      onSuccess();
    },
  });

  const toggleChapter = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 px-3 py-1.5 text-sm border border-gray-700 rounded-lg hover:border-gray-500 text-gray-400 hover:text-white transition-colors"
      >
        <Scissors size={14} />
        拆分系列
      </button>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-900 border border-gray-700 rounded-xl w-full max-w-lg max-h-[80vh] flex flex-col">
        <div className="p-4 border-b border-gray-800">
          <h3 className="text-lg font-bold">拆分系列</h3>
          <p className="text-xs text-gray-500 mt-1">
            选择要拆分到新系列的章节
          </p>
        </div>

        <div className="p-4 border-b border-gray-800">
          <label className="text-sm text-gray-400 mb-1 block">新系列名称</label>
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="输入新系列的名称"
            className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-gray-500"
          />
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          <p className="text-xs text-gray-500 mb-2">
            已选 {selectedIds.size} / {chapters.length} 章节
          </p>
          <div className="space-y-1">
            {chapters.map((ch) => (
              <label
                key={ch.id}
                className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-white/5 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={selectedIds.has(ch.id)}
                  onChange={() => toggleChapter(ch.id)}
                  className="rounded border-gray-600"
                />
                <span className="text-sm font-mono text-gray-500 w-12">
                  #{ch.chapterNumber}
                </span>
                <span className="text-sm">
                  {ch.title ?? `第 ${ch.chapterNumber} 话`}
                </span>
              </label>
            ))}
          </div>
        </div>

        <div className="p-4 border-t border-gray-800 flex justify-end gap-3">
          <button
            onClick={() => {
              setOpen(false);
              setSelectedIds(new Set());
            }}
            className="px-4 py-2 text-sm text-gray-400 hover:text-white"
          >
            取消
          </button>
          <button
            onClick={() => split.mutate()}
            disabled={selectedIds.size === 0 || !newTitle.trim() || split.isPending}
            className="flex items-center gap-2 px-4 py-2 bg-white text-black rounded-lg text-sm font-medium disabled:opacity-50"
          >
            {split.isPending && <Loader2 size={14} className="animate-spin" />}
            确认拆分
          </button>
        </div>

        {split.isError && (
          <p className="px-4 pb-3 text-xs text-red-400">
            {split.error.message}
          </p>
        )}
      </div>
    </div>
  );
}
