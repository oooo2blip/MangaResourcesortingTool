import { describe, it, expect, vi } from "vitest";

// Mock prisma before importing the module
vi.mock("@/lib/db", () => ({
  prisma: {
    manga: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
    },
    mangaTag: {
      findMany: vi.fn(),
    },
  },
}));

import { getRecommendations } from "@/lib/recommendations/engine";
import { prisma } from "@/lib/db";

const mockPrisma = prisma as unknown as {
  manga: {
    findUnique: ReturnType<typeof vi.fn>;
    findMany: ReturnType<typeof vi.fn>;
  };
};

describe("getRecommendations", () => {
  it("returns empty array when manga not found", async () => {
    mockPrisma.manga.findUnique.mockResolvedValue(null);

    const result = await getRecommendations("nonexistent");
    expect(result).toEqual([]);
  });

  it("returns empty when manga has no tags or authors", async () => {
    mockPrisma.manga.findUnique.mockResolvedValue({
      id: "m1",
      tags: [],
      authors: [],
    });

    const result = await getRecommendations("m1");
    expect(result).toEqual([]);
  });

  it("finds related manga by shared tags", async () => {
    mockPrisma.manga.findUnique.mockResolvedValue({
      id: "m1",
      tags: [{ tagId: "t1" }, { tagId: "t2" }],
      authors: [{ authorId: "a1" }],
    });

    const relatedManga = [
      {
        id: "m2",
        title: "Related A",
        tags: [
          { tagId: "t1", tag: { name: "Action" } },
          { tagId: "t2", tag: { name: "Adventure" } },
        ],
        _count: { chapters: 5 },
        score: 0,
      },
      {
        id: "m3",
        title: "Related B",
        tags: [{ tagId: "t1", tag: { name: "Action" } }],
        _count: { chapters: 3 },
        score: 0,
      },
    ];
    mockPrisma.manga.findMany.mockResolvedValue(relatedManga);

    const result = await getRecommendations("m1", 5);

    expect(result.length).toBe(2);
    // m2 has 2 shared tags * 2 = 4 score, m3 has 1 shared tag * 2 = 2 score
    expect(result[0].id).toBe("m2");
    expect(result[0].score).toBeGreaterThan(result[1].score);
  });

  it("respects limit parameter", async () => {
    mockPrisma.manga.findUnique.mockResolvedValue({
      id: "m1",
      tags: [{ tagId: "t1" }],
      authors: [],
    });

    const many = Array.from({ length: 20 }, (_, i) => ({
      id: `m${i + 2}`,
      title: `Manga ${i + 2}`,
      tags: [{ tagId: "t1", tag: { name: "Action" } }],
      _count: { chapters: 1 },
      score: 0,
    }));
    mockPrisma.manga.findMany.mockResolvedValue(many);

    const result = await getRecommendations("m1", 5);
    expect(result.length).toBe(5);
  });
});
