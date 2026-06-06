import { describe, it, expect } from "vitest";
import {
  detectDuplicates,
  detectMissingChapters,
} from "@/lib/import/detector";
import { ScannedEntry } from "@/lib/import/scanner";

function makeEntry(overrides: Partial<ScannedEntry>): ScannedEntry {
  return {
    path: "/manga/Test/Ch001",
    seriesName: "Test",
    chapterNumber: 1,
    pageCount: 20,
    fileHash: "abc123",
    modifiedAt: new Date(),
    ...overrides,
  };
}

describe("detectDuplicates", () => {
  it("identifies entries with the same hash", () => {
    const entries = [
      makeEntry({ path: "/manga/A/Ch1", fileHash: "hash1" }),
      makeEntry({ path: "/manga/B/Ch1", fileHash: "hash1" }),
      makeEntry({ path: "/manga/C/Ch1", fileHash: "hash2" }),
    ];

    const dupes = detectDuplicates(entries);
    expect(dupes).toHaveLength(1);
    expect(dupes[0].hash).toBe("hash1");
    expect(dupes[0].entries).toHaveLength(2);
  });

  it("returns empty when no duplicates", () => {
    const entries = [
      makeEntry({ fileHash: "a" }),
      makeEntry({ fileHash: "b" }),
      makeEntry({ fileHash: "c" }),
    ];

    expect(detectDuplicates(entries)).toHaveLength(0);
  });

  it("handles multiple duplicate groups", () => {
    const entries = [
      makeEntry({ fileHash: "x", path: "/a" }),
      makeEntry({ fileHash: "x", path: "/b" }),
      makeEntry({ fileHash: "y", path: "/c" }),
      makeEntry({ fileHash: "y", path: "/d" }),
      makeEntry({ fileHash: "z", path: "/e" }),
    ];

    const dupes = detectDuplicates(entries);
    expect(dupes).toHaveLength(2);
  });
});

describe("detectMissingChapters", () => {
  it("detects gaps in chapter sequence", () => {
    const entries = [
      makeEntry({ seriesName: "S1", chapterNumber: 1 }),
      makeEntry({ seriesName: "S1", chapterNumber: 2 }),
      makeEntry({ seriesName: "S1", chapterNumber: 3 }),
      makeEntry({ seriesName: "S1", chapterNumber: 5 }),
      makeEntry({ seriesName: "S1", chapterNumber: 8 }),
    ];

    const gaps = detectMissingChapters(entries);
    expect(gaps).toHaveLength(1);
    expect(gaps[0].seriesName).toBe("S1");
    expect(gaps[0].gaps).toEqual([4, 6, 7]);
  });

  it("handles no gaps", () => {
    const entries = [
      makeEntry({ seriesName: "S1", chapterNumber: 1 }),
      makeEntry({ seriesName: "S1", chapterNumber: 2 }),
      makeEntry({ seriesName: "S1", chapterNumber: 3 }),
    ];

    expect(detectMissingChapters(entries)).toHaveLength(0);
  });

  it("handles multiple series independently", () => {
    const entries = [
      makeEntry({ seriesName: "A", chapterNumber: 1 }),
      makeEntry({ seriesName: "A", chapterNumber: 3 }),
      makeEntry({ seriesName: "B", chapterNumber: 1 }),
      makeEntry({ seriesName: "B", chapterNumber: 2 }),
    ];

    const gaps = detectMissingChapters(entries);
    expect(gaps).toHaveLength(1);
    expect(gaps[0].seriesName).toBe("A");
    expect(gaps[0].gaps).toEqual([2]);
  });

  it("skips entries with null chapter numbers", () => {
    const entries = [
      makeEntry({ seriesName: "S1", chapterNumber: null }),
      makeEntry({ seriesName: "S1", chapterNumber: 1 }),
      makeEntry({ seriesName: "S1", chapterNumber: 2 }),
    ];

    expect(detectMissingChapters(entries)).toHaveLength(0);
  });

  it("handles single chapter series", () => {
    const entries = [
      makeEntry({ seriesName: "S1", chapterNumber: 5 }),
    ];

    expect(detectMissingChapters(entries)).toHaveLength(0);
  });
});
