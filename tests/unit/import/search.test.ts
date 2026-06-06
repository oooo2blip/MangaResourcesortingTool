import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/db", () => ({
  prisma: {
    manga: {
      findMany: vi.fn(),
      count: vi.fn(),
    },
  },
}));

import { fullTextSearch } from "@/lib/search/full-text";
import { prisma } from "@/lib/db";

const mockPrisma = prisma as unknown as {
  manga: {
    findMany: ReturnType<typeof vi.fn>;
    count: ReturnType<typeof vi.fn>;
  };
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("fullTextSearch", () => {
  it("returns empty results for empty query", async () => {
    const result = await fullTextSearch("");
    expect(result).toEqual({ results: [], total: 0 });
  });

  it("returns empty results for whitespace-only query", async () => {
    const result = await fullTextSearch("   ");
    expect(result).toEqual({ results: [], total: 0 });
  });

  it("calls prisma with correct search criteria", async () => {
    const mockResults = [
      { id: "1", title: "One Piece", description: null, coverImagePath: null, status: "ONGOING" },
    ];
    mockPrisma.manga.findMany.mockResolvedValue(mockResults);
    mockPrisma.manga.count.mockResolvedValue(1);

    const result = await fullTextSearch("One Piece", 20, 0);

    expect(result.results).toEqual(mockResults);
    expect(result.total).toBe(1);
    expect(mockPrisma.manga.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        take: 20,
        skip: 0,
      })
    );
  });

  it("respects limit and offset", async () => {
    mockPrisma.manga.findMany.mockResolvedValue([]);
    mockPrisma.manga.count.mockResolvedValue(0);

    await fullTextSearch("test", 5, 10);

    expect(mockPrisma.manga.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        take: 5,
        skip: 10,
      })
    );
  });

  it("searches across title, description, alternative titles, and author names", async () => {
    mockPrisma.manga.findMany.mockResolvedValue([]);
    mockPrisma.manga.count.mockResolvedValue(0);

    await fullTextSearch("Naruto");

    const callArgs = mockPrisma.manga.findMany.mock.calls[0][0];
    expect(callArgs.where.OR).toHaveLength(4);
    expect(callArgs.where.OR[0]).toEqual({ title: { contains: "Naruto", mode: "insensitive" } });
    expect(callArgs.where.OR[1]).toEqual({ description: { contains: "Naruto", mode: "insensitive" } });
    expect(callArgs.where.OR[2]).toEqual({ alternativeTitles: { hasSome: ["Naruto"] } });
    expect(callArgs.where.OR[3]).toHaveProperty("authors");
  });
});
