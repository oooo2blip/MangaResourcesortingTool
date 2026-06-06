import { z } from "zod";

export const startImportSchema = z.object({
  sourcePath: z.string().min(1),
  options: z
    .object({
      recursive: z.boolean().default(true),
      skipExisting: z.boolean().default(true),
      detectDuplicates: z.boolean().default(true),
      detectGaps: z.boolean().default(true),
    })
    .optional()
    .default({}),
});

export const resolvePendingSchema = z.object({
  action: z.enum(["resolve", "dismiss"]),
  resolution: z.record(z.unknown()).optional(),
});

export type StartImportInput = z.infer<typeof startImportSchema>;
export type ResolvePendingInput = z.infer<typeof resolvePendingSchema>;
