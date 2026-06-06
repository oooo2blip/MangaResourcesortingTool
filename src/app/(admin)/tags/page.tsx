"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Tags, Merge } from "lucide-react";

export default function TagsPage() {
  const queryClient = useQueryClient();
  const [mergeSource, setMergeSource] = useState("");
  const [mergeTarget, setMergeTarget] = useState("");
  const [newTagName, setNewTagName] = useState("");
  const [newTagCategory, setNewTagCategory] = useState("GENRE");

  const { data } = useQuery({
    queryKey: ["tags"],
    queryFn: async () => {
      const res = await fetch("/api/tags");
      return res.json();
    },
  });

  const createTag = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/tags", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newTagName, category: newTagCategory }),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tags"] });
      setNewTagName("");
    },
  });

  const mergeTags = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/tags/merge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sourceTagId: mergeSource, targetTagId: mergeTarget }),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tags"] });
      setMergeSource("");
      setMergeTarget("");
    },
  });

  const tags = data?.data ?? [];
  const categories = ["GENRE", "THEME", "DEMOGRAPHIC", "CONTENT_WARNING"];

  return (
    <div className="max-w-4xl">
      <h2 className="text-2xl font-bold mb-6">标签管理</h2>

      {/* Create Tag */}
      <div className="border border-gray-800 rounded-xl p-4 mb-6">
        <h3 className="text-sm font-medium mb-3 flex items-center gap-2">
          <Tags size={16} /> 创建标签
        </h3>
        <div className="flex gap-2">
          <input
            type="text"
            value={newTagName}
            onChange={(e) => setNewTagName(e.target.value)}
            placeholder="标签名称"
            className="flex-1 bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm"
          />
          <select
            value={newTagCategory}
            onChange={(e) => setNewTagCategory(e.target.value)}
            className="bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm"
          >
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <button
            onClick={() => createTag.mutate()}
            disabled={!newTagName.trim()}
            className="px-4 py-2 bg-white text-black rounded-lg text-sm font-medium disabled:opacity-50"
          >
            创建
          </button>
        </div>
      </div>

      {/* Merge Tags */}
      <div className="border border-gray-800 rounded-xl p-4 mb-6">
        <h3 className="text-sm font-medium mb-3 flex items-center gap-2">
          <Merge size={16} /> 合并标签
        </h3>
        <div className="flex gap-2 items-center">
          <select
            value={mergeSource}
            onChange={(e) => setMergeSource(e.target.value)}
            className="flex-1 bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm"
          >
            <option value="">选择源标签...</option>
            {tags.map((t: { id: string; name: string }) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
          <span className="text-gray-600 text-sm">&rarr;</span>
          <select
            value={mergeTarget}
            onChange={(e) => setMergeTarget(e.target.value)}
            className="flex-1 bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm"
          >
            <option value="">选择目标标签...</option>
            {tags.map((t: { id: string; name: string }) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
          <button
            onClick={() => mergeTags.mutate()}
            disabled={!mergeSource || !mergeTarget || mergeSource === mergeTarget}
            className="px-4 py-2 bg-red-900/50 text-red-300 rounded-lg text-sm font-medium disabled:opacity-50"
          >
            合并
          </button>
        </div>
      </div>

      {/* Tags List */}
      <h3 className="font-medium mb-3">所有标签 ({tags.length})</h3>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
        {tags.map((tag: { id: string; name: string; category: string; _count?: { manga: number } }) => (
          <div
            key={tag.id}
            className="flex items-center justify-between border border-gray-800 rounded-lg px-3 py-2"
          >
            <div>
              <span className="text-sm">{tag.name}</span>
              <span className="text-xs text-gray-600 ml-2">{tag.category}</span>
            </div>
            <span className="text-xs text-gray-500">{tag._count?.manga ?? 0}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
