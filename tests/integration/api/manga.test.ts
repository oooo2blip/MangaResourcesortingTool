import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

vi.mock("@/lib/db", () => ({
  prisma: {
    manga: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      count: vi.fn(),
    },
    mangaTag: {
      deleteMany: vi.fn(),
      createMany: vi.fn(),
    },
    mangaAuthor: {
      deleteMany: vi.fn(),
      createMany: vi.fn(),
    },
    historySnapshot: {
      create: vi.fn(),
    },
    $transaction: vi.fn((fn: unknown) => {
      if (typeof fn === "function") return fn(prisma);
      return Promise.all(fn as Promise<unknown>[]);
    }),
  },
}));

import { GET, POST } from "@/app/api/manga/route";
import { prisma } from "@/lib/db";

const mockPrisma = prisma as unknown as {
  manga: {
    findMany: ReturnType<typeof vi.fn>;
    findUnique: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
    count: ReturnType<typeof vi.fn>;
  };
  historySnapshot: { create: ReturnType<typeof vi.fn> };
};

function makeRequest(url: string, init?: RequestInit): NextRequest {
  return new NextRequest(new URL(url, "http://localhost:3000"), init as never);
}

describe("GET /api/manga", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns paginated manga list with correct response format", async () => {
    const mockData = [
      {
        id: "m1",
        title: "One Piece",
        status: "ONGOING",
        _count: { chapters: 100 },
        tags: [{ tag: { name: "Action" } }],
        authors: [{ author: { name: "Oda" } }],
      },
    ];
    mockPrisma.manga.findMany.mockResolvedValue(mockData);
    mockPrisma.manga.count.mockResolvedValue(1);

    const req = makeRequest("http://localhost:3000/api/manga?page=1&limit=20");
    const res = await GET(req);
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body).toHaveProperty("data");
    expect(body).toHaveProperty("meta");
    expect(body.meta).toEqual({
      page: 1,
      limit: 20,
      total: 1,
      totalPages: 1,
    });
    expect(body.data).toHaveLength(1);
    expect(body.data[0].title).toBe("One Piece");
  });

  it("applies status filter", async () => {
    mockPrisma.manga.findMany.mockResolvedValue([]);
    mockPrisma.manga.count.mockResolvedValue(0);

    const req = makeRequest("http://localhost:3000/api/manga?status=COMPLETED");
    await GET(req);

    expect(mockPrisma.manga.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ status: "COMPLETED" }),
      })
    );
  });

  it("applies search filter", async () => {
    mockPrisma.manga.findMany.mockResolvedValue([]);
    mockPrisma.manga.count.mockResolvedValue(0);

    const req = makeRequest("http://localhost:3000/api/manga?search=Naruto");
    await GET(req);

    const callArgs = mockPrisma.manga.findMany.mock.calls[0][0];
    expect(callArgs.where.OR).toBeDefined();
    expect(callArgs.where.OR[0].title.contains).toBe("Naruto");
  });

  it("defaults to page 1, limit 20, sorted by updatedAt desc", async () => {
    mockPrisma.manga.findMany.mockResolvedValue([]);
    mockPrisma.manga.count.mockResolvedValue(0);

    const req = makeRequest("http://localhost:3000/api/manga");
    await GET(req);

    expect(mockPrisma.manga.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        skip: 0,
        take: 20,
        orderBy: { updatedAt: "desc" },
      })
    );
  });

  it("returns 400 for invalid pagination params", async () => {
    const req = makeRequest("http://localhost:3000/api/manga?page=-1");
    const res = await GET(req);

    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body).toHaveProperty("error");
  });
});

describe("POST /api/manga", () => {
  beforeEach(() => vi.clearAllMocks());

  it("creates manga and returns 201 with correct format", async () => {
    const created = {
      id: "new-id",
      title: "New Manga",
      alternativeTitles: [],
      status: "UNKNOWN",
      tags: [],
      authors: [],
    };
    mockPrisma.manga.create.mockResolvedValue(created);

    const req = makeRequest("http://localhost:3000/api/manga", {
      method: "POST",
      body: JSON.stringify({ title: "New Manga" }),
      headers: { "Content-Type": "application/json" },
    });
    const res = await POST(req);
    const body = await res.json();

    expect(res.status).toBe(201);
    expect(body.data.title).toBe("New Manga");
  });

  it("returns 400 when title is missing", async () => {
    const req = makeRequest("http://localhost:3000/api/manga", {
      method: "POST",
      body: JSON.stringify({}),
      headers: { "Content-Type": "application/json" },
    });
    const res = await POST(req);

    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBe("Validation failed");
    expect(body.details).toBeDefined();
  });

  it("returns 400 when title is empty string", async () => {
    const req = makeRequest("http://localhost:3000/api/manga", {
      method: "POST",
      body: JSON.stringify({ title: "" }),
      headers: { "Content-Type": "application/json" },
    });
    const res = await POST(req);

    expect(res.status).toBe(400);
  });

  it("records history snapshot on creation", async () => {
    mockPrisma.manga.create.mockResolvedValue({
      id: "m1",
      title: "Test",
      tags: [],
      authors: [],
    });
    mockPrisma.historySnapshot.create.mockResolvedValue({});

    const req = makeRequest("http://localhost:3000/api/manga", {
      method: "POST",
      body: JSON.stringify({ title: "Test" }),
      headers: { "Content-Type": "application/json" },
    });
    await POST(req);

    expect(mockPrisma.historySnapshot.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          entityType: "Manga",
          action: "CREATE",
        }),
      })
    );
  });
});
