"use client";

import { useState, useCallback } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Save, Loader2 } from "lucide-react";

interface Chapter {
  id: string;
  chapterNumber: number;
  title: string | null;
  pageCount: number;
  sortOrder: number;
}

interface ChapterReorderProps {
  mangaId: string;
  initialChapters: Chapter[];
  onSaved: () => void;
}

function SortableChapterItem({ chapter }: { chapter: Chapter }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: chapter.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex items-center gap-3 px-4 py-3 border-b border-gray-800 last:border-0 bg-gray-950"
    >
      <button
        {...attributes}
        {...listeners}
        className="text-gray-600 hover:text-gray-400 cursor-grab active:cursor-grabbing"
      >
        <GripVertical size={16} />
      </button>
      <span className="text-sm font-mono text-gray-500 w-16">
        #{chapter.chapterNumber}
      </span>
      <span className="text-sm flex-1">
        {chapter.title ?? `第 ${chapter.chapterNumber} 话`}
      </span>
      <span className="text-xs text-gray-600">{chapter.pageCount} 页</span>
    </div>
  );
}

export function ChapterReorder({ mangaId, initialChapters, onSaved }: ChapterReorderProps) {
  const [chapters, setChapters] = useState(initialChapters);
  const [hasChanges, setHasChanges] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const save = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/admin/series/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mangaId,
          chapters: chapters.map((ch, i) => ({ id: ch.id, sortOrder: i })),
        }),
      });
      if (!res.ok) throw new Error("Reorder failed");
      return res.json();
    },
    onSuccess: () => {
      setHasChanges(false);
      onSaved();
    },
  });

  const handleDragEnd = useCallback((event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      setChapters((items) => {
        const oldIndex = items.findIndex((i) => i.id === active.id);
        const newIndex = items.findIndex((i) => i.id === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
      setHasChanges(true);
    }
  }, []);

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <p className="text-xs text-gray-500">拖拽章节调整阅读顺序</p>
        {hasChanges && (
          <button
            onClick={() => save.mutate()}
            disabled={save.isPending}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-medium hover:bg-blue-500 disabled:opacity-50"
          >
            {save.isPending ? (
              <Loader2 size={12} className="animate-spin" />
            ) : (
              <Save size={12} />
            )}
            保存顺序
          </button>
        )}
      </div>

      <div className="border border-gray-800 rounded-xl overflow-hidden">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext items={chapters} strategy={verticalListSortingStrategy}>
            {chapters.map((chapter) => (
              <SortableChapterItem key={chapter.id} chapter={chapter} />
            ))}
          </SortableContext>
        </DndContext>
        {chapters.length === 0 && (
          <div className="py-8 text-center text-gray-600 text-sm">暂无章节</div>
        )}
      </div>
    </div>
  );
}
