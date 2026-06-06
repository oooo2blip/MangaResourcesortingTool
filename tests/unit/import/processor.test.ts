import { describe, it, expect, vi, beforeEach } from "vitest";
import { ScannedEntry } from "@/lib/import/scanner";

// Mock all dependencies of the processor
vi.mock("@/lib/db", () => {
  const mockTx = {
    manga: { create: vi.fn().mockResolvedValue({ id: "new-manga-id" }) },
    chapter: { create: vi.fn().mockResolvedValue({ id: "new-ch-id" }), aggregate: vi.fn().mockResolvedValue({ _max: { sortOrder: 0 } }) },
    importJobItem: { create: vi.fn().mockResolvedValue({ id: "item-id" }) },
  };
  return {
    prisma: {
      importJob: {
        findUniqueOrThrow: vi.fn(),
        update: vi.fn(),
      },
      manga: { findMany: vi.fn() },
      pendingRecord: { create: vi.fn() },
      chapter: { create: vi.fn(), aggregate: vi.fn() },
      importJobItem: { create: vi.fn() },
      $transaction: vi.fn((fn: (tx: typeof mockTx) => Promise<unknown>) => fn(mockTx)),
    },
  };
});

vi.mock("@/lib/import/scanner", () => ({
  scanDirectory: vi.fn(),
}));

vi.mock("@/lib/import/detector", () => ({
  detect: vi.fn(),
}));

vi.mock("@/lib/import/reconciler", () => ({
  reconcile: vi.fn(),
}));

import { processImportJob } from "@/lib/import/processor";
import { scanDirectory } from "@/lib/import/scanner";
import { detect } from "@/lib/import/detector";
import { reconcile } from "@/lib/import/reconciler";
import { prisma } from "@/lib/db";

const mockPrisma = prisma as unknown as {
  importJob: {
    findUniqueOrThrow: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
  };
  manga: { findMany: ReturnType<typeof vi.fn> };
  pendingRecord: { create: ReturnType<typeof vi.fn> };
  chapter: { create: ReturnType<typeof vi.fn>; aggregate: ReturnType<typeof vi.fn> };
  importJobItem: { create: ReturnType<typeof vi.fn> };
  $transaction: ReturnType<typeof vi.fn>;
};

const mockScan = scanDirectory as ReturnType<typeof vi.fn>;
const mockDetect = detect as ReturnType<typeof vi.fn>;
const mockReconcile = reconcile as ReturnType<typeof vi.fn>;

describe("processImportJob", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("transitions job through status stages", async () => {
    mockPrisma.importJob.findUniqueOrThrow.mockResolvedValue({
      id: "job1",
      sourcePath: "/manga",
    });
    mockScan.mockResolvedValue([]);
    mockDetect.mockReturnValue({ duplicates: [], missingChapters: [] });
    mockPrisma.manga.findMany.mockResolvedValue([]);
    mockReconcile.mockReturnValue({
      newSeries: new Map(),
      newChapters: [],
      metadataChanges: [],
      deletedFromDisk: [],
    });

    await processImportJob("job1");

    const statusUpdates = mockPrisma.importJob.update.mock.calls
      .filter((call: unknown[]) => (call[0] as { data: { status?: string } }).data.status)
      .map((call: unknown[]) => (call[0] as { data: { status: string } }).data.status);

    expect(statusUpdates).toContain("SCANNING");
    expect(statusUpdates).toContain("PROCESSING");
    expect(statusUpdates).toContain("COMPLETED");
  });

  it("creates pending records for duplicates", async () => {
    mockPrisma.importJob.findUniqueOrThrow.mockResolvedValue({
      id: "job1",
      sourcePath: "/manga",
    });

    const entries: ScannedEntry[] = [
      { path: "/manga/A/Ch1", seriesName: "A", chapterNumber: 1, pageCount: 10, fileHash: "same", modifiedAt: new Date() },
      { path: "/manga/B/Ch1", seriesName: "B", chapterNumber: 1, pageCount: 10, fileHash: "same", modifiedAt: new Date() },
    ];
    mockScan.mockResolvedValue(entries);
    mockDetect.mockReturnValue({
      duplicates: [{ hash: "same", entries }],
      missingChapters: [],
    });
    mockPrisma.manga.findMany.mockResolvedValue([]);
    mockReconcile.mockReturnValue({
      newSeries: new Map(),
      newChapters: [],
      metadataChanges: [],
      deletedFromDisk: [],
    });

    await processImportJob("job1");

    expect(mockPrisma.pendingRecord.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          type: "DUPLICATE",
          severity: "WARNING",
        }),
      })
    );
  });

  it("creates pending records for missing chapters", async () => {
    mockPrisma.importJob.findUniqueOrThrow.mockResolvedValue({
      id: "job1",
      sourcePath: "/manga",
    });
    mockScan.mockResolvedValue([]);
    mockDetect.mockReturnValue({
      duplicates: [],
      missingChapters: [{ seriesName: "Test", gaps: [3, 4], existingNumbers: [1, 2, 5] }],
    });
    mockPrisma.manga.findMany.mockResolvedValue([]);
    mockReconcile.mockReturnValue({
      newSeries: new Map(),
      newChapters: [],
      metadataChanges: [],
      deletedFromDisk: [],
    });

    await processImportJob("job1");

    expect(mockPrisma.pendingRecord.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          type: "MISSING_CHAPTER",
          severity: "INFO",
        }),
      })
    );
  });

  it("marks job as FAILED on error", async () => {
    mockPrisma.importJob.findUniqueOrThrow.mockResolvedValue({
      id: "job1",
      sourcePath: "/nonexistent",
    });
    mockScan.mockRejectedValue(new Error("Directory not found"));

    await expect(processImportJob("job1")).rejects.toThrow("Directory not found");

    expect(mockPrisma.importJob.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: "FAILED" }),
      })
    );
  });

  it("processes new series through transaction", async () => {
    mockPrisma.importJob.findUniqueOrThrow.mockResolvedValue({
      id: "job1",
      sourcePath: "/manga",
    });

    const entry: ScannedEntry = {
      path: "/manga/NewSeries/Ch001",
      seriesName: "NewSeries",
      chapterNumber: 1,
      pageCount: 20,
      fileHash: "hash1",
      modifiedAt: new Date(),
    };
    mockScan.mockResolvedValue([entry]);
    mockDetect.mockReturnValue({ duplicates: [], missingChapters: [] });
    mockPrisma.manga.findMany.mockResolvedValue([]);

    const newSeriesMap = new Map([["NewSeries", [entry]]]);
    mockReconcile.mockReturnValue({
      newSeries: newSeriesMap,
      newChapters: [],
      metadataChanges: [],
      deletedFromDisk: [],
    });

    await processImportJob("job1");

    expect(mockPrisma.$transaction).toHaveBeenCalled();
  });
});
