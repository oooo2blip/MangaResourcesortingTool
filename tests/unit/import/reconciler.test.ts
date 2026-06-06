import { describe, it, expect } from "vitest";
import { reconcile, ExistingData } from "@/lib/import/reconciler";
import { ScannedEntry } from "@/lib/import/scanner";

function makeEntry(overrides: Partial<ScannedEntry> = {}): ScannedEntry {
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

function makeExistingData(
  manga: ExistingData["manga"] = []
): ExistingData {
  return { manga };
}

describe("reconcile", () => {
  it("identifies new series when DB is empty", () => {
    const entries = [
      makeEntry({ seriesName: "NewManga", path: "/manga/NewManga/Ch1" }),
      makeEntry({ seriesName: "NewManga", path: "/manga/NewManga/Ch2", chapterNumber: 2, fileHash: "def" }),
    ];

    const result = reconcile(entries, makeExistingData());

    expect(result.newSeries.size).toBe(1);
    expect(result.newSeries.get("NewManga")).toHaveLength(2);
    expect(result.newChapters).toHaveLength(0);
    expect(result.metadataChanges).toHaveLength(0);
  });

  it("identifies new chapters for existing series", () => {
    const existing = makeExistingData([
      {
        id: "manga1",
        title: "Test",
        alternativeTitles: [],
        description: null,
        status: "ONGOING",
        coverImagePath: null,
        folderPath: "/manga/Test",
        createdAt: new Date(),
        updatedAt: new Date(),
        chapters: [
          {
            id: "ch1",
            mangaId: "manga1",
            chapterNumber: 1,
            title: null,
            pageCount: 20,
            filePath: "/manga/Test/Ch001",
            fileHash: "abc123",
            importStatus: "IMPORTED",
            sortOrder: 0,
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        ],
      },
    ]);

    const entries = [
      makeEntry({ path: "/manga/Test/Ch001", fileHash: "abc123" }),
      makeEntry({ path: "/manga/Test/Ch002", chapterNumber: 2, fileHash: "new_hash" }),
    ];

    const result = reconcile(entries, existing);

    expect(result.newSeries.size).toBe(0);
    expect(result.newChapters).toHaveLength(1);
    expect(result.newChapters[0].path).toBe("/manga/Test/Ch002");
  });

  it("detects metadata changes", () => {
    const existing = makeExistingData([
      {
        id: "manga1",
        title: "Test",
        alternativeTitles: [],
        description: null,
        status: "ONGOING",
        coverImagePath: null,
        folderPath: "/manga/Test",
        createdAt: new Date(),
        updatedAt: new Date(),
        chapters: [
          {
            id: "ch1",
            mangaId: "manga1",
            chapterNumber: 1,
            title: null,
            pageCount: 20,
            filePath: "/manga/Test/Ch001",
            fileHash: "abc123",
            importStatus: "IMPORTED",
            sortOrder: 0,
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        ],
      },
    ]);

    const entries = [
      makeEntry({
        path: "/manga/Test/Ch001",
        fileHash: "abc123",
        pageCount: 25, // changed
      }),
    ];

    const result = reconcile(entries, existing);

    expect(result.metadataChanges).toHaveLength(1);
    expect(result.metadataChanges[0].changes.pageCount).toEqual({
      old: 20,
      new: 25,
    });
  });

  it("detects chapters deleted from disk", () => {
    const existing = makeExistingData([
      {
        id: "manga1",
        title: "Test",
        alternativeTitles: [],
        description: null,
        status: "ONGOING",
        coverImagePath: null,
        folderPath: "/manga/Test",
        createdAt: new Date(),
        updatedAt: new Date(),
        chapters: [
          {
            id: "ch1",
            mangaId: "manga1",
            chapterNumber: 1,
            title: null,
            pageCount: 20,
            filePath: "/manga/Test/Ch001",
            fileHash: "abc123",
            importStatus: "IMPORTED",
            sortOrder: 0,
            createdAt: new Date(),
            updatedAt: new Date(),
          },
          {
            id: "ch2",
            mangaId: "manga1",
            chapterNumber: 2,
            title: null,
            pageCount: 18,
            filePath: "/manga/Test/Ch002",
            fileHash: "def456",
            importStatus: "IMPORTED",
            sortOrder: 1,
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        ],
      },
    ]);

    // Only Ch001 exists on disk
    const entries = [
      makeEntry({ path: "/manga/Test/Ch001", fileHash: "abc123" }),
    ];

    const result = reconcile(entries, existing);

    expect(result.deletedFromDisk).toHaveLength(1);
    expect(result.deletedFromDisk[0].id).toBe("ch2");
  });
});
