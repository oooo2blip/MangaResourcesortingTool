import { z } from "zod";

export const createChapterSchema = z.object({
  mangaId: z.string().min(1),
  chapterNumber: z.number().min(0),
  title: z.string().optional(),
  pageCount: z.number().int().min(0).default(0),
  filePath: z.string().min(1),
  fileHash: z.string().optional(),
  sortOrder: z.number().int().optional(),
});

export const updateChapterSchema = createChapterSchema.partial().omit({
  mangaId: true,
});

export const reorderChaptersSchema = z.object({
  mangaId: z.string().min(1),
  chapters: z.array(
    z.object({
      id: z.string().min(1),
      sortOrder: z.number().int(),
    })
  ),
});

export type CreateChapterInput = z.infer<typeof createChapterSchema>;
export type UpdateChapterInput = z.infer<typeof updateChapterSchema>;
export type ReorderChaptersInput = z.infer<typeof reorderChaptersSchema>;
