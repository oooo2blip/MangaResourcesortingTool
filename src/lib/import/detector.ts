import { ScannedEntry } from "./scanner";

export interface DuplicateGroup {
  hash: string;
  entries: ScannedEntry[];
}

export interface MissingChapterGap {
  seriesName: string;
  gaps: number[];
  existingNumbers: number[];
}

export interface DetectionResult {
  duplicates: DuplicateGroup[];
  missingChapters: MissingChapterGap[];
}

export function detectDuplicates(entries: ScannedEntry[]): DuplicateGroup[] {
  const byHash = new Map<string, ScannedEntry[]>();

  for (const entry of entries) {
    const existing = byHash.get(entry.fileHash);
    if (existing) {
      existing.push(entry);
    } else {
      byHash.set(entry.fileHash, [entry]);
    }
  }

  const duplicates: DuplicateGroup[] = [];
  for (const [hash, group] of byHash) {
    if (group.length > 1) {
      duplicates.push({ hash, entries: group });
    }
  }

  return duplicates;
}

export function detectMissingChapters(
  entries: ScannedEntry[]
): MissingChapterGap[] {
  const bySeries = new Map<string, number[]>();

  for (const entry of entries) {
    if (entry.chapterNumber === null) continue;
    const existing = bySeries.get(entry.seriesName);
    if (existing) {
      existing.push(entry.chapterNumber);
    } else {
      bySeries.set(entry.seriesName, [entry.chapterNumber]);
    }
  }

  const results: MissingChapterGap[] = [];

  for (const [seriesName, numbers] of bySeries) {
    const sorted = [...new Set(numbers)].sort((a, b) => a - b);
    if (sorted.length < 2) continue;

    const min = sorted[0];
    const max = sorted[sorted.length - 1];

    // Only detect integer gaps
    const gaps: number[] = [];
    for (let i = Math.ceil(min); i <= Math.floor(max); i++) {
      if (!sorted.includes(i)) {
        gaps.push(i);
      }
    }

    if (gaps.length > 0) {
      results.push({ seriesName, gaps, existingNumbers: sorted });
    }
  }

  return results;
}

export function detect(entries: ScannedEntry[]): DetectionResult {
  return {
    duplicates: detectDuplicates(entries),
    missingChapters: detectMissingChapters(entries),
  };
}
