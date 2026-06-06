import { z } from "zod";

export const createMangaSchema = z.object({
  title: z.string().min(1).max(500),
  alternativeTitles: z.array(z.string()).optional().default([]),
  description: z.string().optional(),
  status: z
    .enum(["ONGOING", "COMPLETED", "HIATUS", "CANCELLED", "UNKNOWN"])
    .optional(),
  authorIds: z.array(z.string()).optional(),
  tagIds: z.array(z.string()).optional(),
  coverImagePath: z.string().optional(),
  folderPath: z.string().optional(),
});

export const updateMangaSchema = createMangaSchema.partial();

export const mangaListQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().optional(),
  status: z
    .enum(["ONGOING", "COMPLETED", "HIATUS", "CANCELLED", "UNKNOWN"])
    .optional(),
  tagIds: z.string().optional(), // comma-separated
  authorId: z.string().optional(),
  sortBy: z.enum(["title", "updatedAt", "createdAt"]).default("updatedAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export type CreateMangaInput = z.infer<typeof createMangaSchema>;
export type UpdateMangaInput = z.infer<typeof updateMangaSchema>;
export type MangaListQuery = z.infer<typeof mangaListQuerySchema>;
