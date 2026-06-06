import { readdir, stat } from "node:fs/promises";
import { join } from "node:path";
import { parseChapterNumber, parseSeriesName } from "./parser";
import { hashChapterFolder, getPageCount, isImageFile } from "@/lib/utils/hash";

export interface ScannedEntry {
  path: string;
  seriesName: string;
  chapterNumber: number | null;
  pageCount: number;
  fileHash: string;
  modifiedAt: Date;
}

export interface ScanOptions {
  recursive?: boolean;
}

export async function scanDirectory(
  rootPath: string,
  options: ScanOptions = {}
): Promise<ScannedEntry[]> {
  const { recursive = true } = options;
  const entries: ScannedEntry[] = [];

  const rootStat = await stat(rootPath);
  if (!rootStat.isDirectory()) {
    throw new Error(`Path is not a directory: ${rootPath}`);
  }

  const seriesDirs = await readdir(rootPath, { withFileTypes: true });

  for (const seriesDir of seriesDirs) {
    if (!seriesDir.isDirectory() || seriesDir.name.startsWith(".")) continue;

    const seriesPath = join(rootPath, seriesDir.name);
    const chapterDirs = await readdir(seriesPath, { withFileTypes: true });

    for (const chapterDir of chapterDirs) {
      if (!chapterDir.isDirectory() || chapterDir.name.startsWith(".")) continue;

      const chapterPath = join(seriesPath, chapterDir.name);

      try {
        const pageCount = await getPageCount(chapterPath);
        if (pageCount === 0) continue;

        const fileHash = await hashChapterFolder(chapterPath);
        const chapterStat = await stat(chapterPath);
        const chapterNumber = parseChapterNumber(chapterDir.name);
        const seriesName = parseSeriesName(chapterPath, rootPath);

        entries.push({
          path: chapterPath,
          seriesName,
          chapterNumber,
          pageCount,
          fileHash,
          modifiedAt: chapterStat.mtime,
        });
      } catch {
        // Skip folders that can't be read
      }
    }
  }

  return entries;
}
