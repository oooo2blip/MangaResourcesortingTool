"use client";

import { useRouter } from "next/navigation";
import { ChapterReorder } from "@/components/admin/chapter-reorder";
import { SplitDialog } from "@/components/admin/split-dialog";

interface Chapter {
  id: string;
  chapterNumber: number;
  title: string | null;
  pageCount: number;
  sortOrder: number;
}

interface MangaDetailClientProps {
  mangaId: string;
  chapters: Chapter[];
}

export function MangaDetailClient({ mangaId, chapters }: MangaDetailClientProps) {
  const router = useRouter();

  const refresh = () => router.refresh();

  return (
    <div className="mt-10">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold">章节列表</h2>
        <SplitDialog
          mangaId={mangaId}
          chapters={chapters}
          onSuccess={refresh}
        />
      </div>

      <ChapterReorder
        mangaId={mangaId}
        initialChapters={chapters}
        onSaved={refresh}
      />
    </div>
  );
}
