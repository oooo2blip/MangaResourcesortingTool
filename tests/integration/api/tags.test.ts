import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

vi.mock("@/lib/db", () => {
  const mockPrismaInstance = {
    tag: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      delete: vi.fn(),
    },
    mangaTag: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      deleteMany: vi.fn(),
    },
    historySnapshot: { create: vi.fn() },
    $transaction: vi.fn(),
  };
  // Make $transaction call the function with the same mock instance
  mockPrismaInstance.$transaction.mockImplementation((fn: unknown) => {
    if (typeof fn === "function") {
      return fn(mockPrismaInstance);
    }
    return Promise.all(fn as Promise<unknown>[]);
  });
  return { prisma: mockPrismaInstance };
});

import { GET, POST } from "@/app/api/tags/route";
import { POST as mergeTags } from "@/app/api/tags/merge/route";
import { prisma } from "@/lib/db";

const mockPrisma = prisma as unknown as {
  tag: {
    findMany: ReturnType<typeof vi.fn>;
    findUnique: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
  };
  mangaTag: {
    findMany: ReturnType<typeof vi.fn>;
    findUnique: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    deleteMany: ReturnType<typeof vi.fn>;
  };
  historySnapshot: { create: ReturnType<typeof vi.fn> };
};

function makeRequest(url: string, init?: RequestInit): NextRequest {
  return new NextRequest(new URL(url, "http://localhost:3000"), init as never);
}

describe("GET /api/tags", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns all tags", async () => {
    const tags = [
      { id: "t1", name: "Action", category: "GENRE", _count: { manga: 5 } },
      { id: "t2", name: "Romance", category: "GENRE", _count: { manga: 3 } },
    ];
    mockPrisma.tag.findMany.mockResolvedValue(tags);

    const req = makeRequest("http://localhost:3000/api/tags");
    const res = await GET(req);
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.data).toHaveLength(2);
    expect(body.data[0].name).toBe("Action");
  });

  it("filters by category", async () => {
    mockPrisma.tag.findMany.mockResolvedValue([]);

    const req = makeRequest("http://localhost:3000/api/tags?category=THEME");
    await GET(req);

    expect(mockPrisma.tag.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { category: "THEME" },
      })
    );
  });
});

describe("POST /api/tags", () => {
  beforeEach(() => vi.clearAllMocks());

  it("creates a tag and returns 201", async () => {
    mockPrisma.tag.create.mockResolvedValue({
      id: "new-tag",
      name: "Sci-Fi",
      category: "GENRE",
    });

    const req = makeRequest("http://localhost:3000/api/tags", {
      method: "POST",
      body: JSON.stringify({ name: "Sci-Fi", category: "GENRE" }),
      headers: { "Content-Type": "application/json" },
    });
    const res = await POST(req);
    const body = await res.json();

    expect(res.status).toBe(201);
    expect(body.data.name).toBe("Sci-Fi");
  });

  it("returns 400 for empty name", async () => {
    const req = makeRequest("http://localhost:3000/api/tags", {
      method: "POST",
      body: JSON.stringify({ name: "" }),
      headers: { "Content-Type": "application/json" },
    });
    const res = await POST(req);

    expect(res.status).toBe(400);
  });

  it("returns 400 for invalid category", async () => {
    const req = makeRequest("http://localhost:3000/api/tags", {
      method: "POST",
      body: JSON.stringify({ name: "Test", category: "INVALID" }),
      headers: { "Content-Type": "application/json" },
    });
    const res = await POST(req);

    expect(res.status).toBe(400);
  });
});

describe("POST /api/tags/merge", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns 400 when merging tag into itself", async () => {
    const req = makeRequest("http://localhost:3000/api/tags/merge", {
      method: "POST",
      body: JSON.stringify({ sourceTagId: "t1", targetTagId: "t1" }),
      headers: { "Content-Type": "application/json" },
    });
    const res = await mergeTags(req);

    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toContain("Cannot merge");
  });

  it("returns 404 when source or target not found", async () => {
    mockPrisma.tag.findUnique.mockResolvedValue(null);

    const req = makeRequest("http://localhost:3000/api/tags/merge", {
      method: "POST",
      body: JSON.stringify({ sourceTagId: "t1", targetTagId: "t2" }),
      headers: { "Content-Type": "application/json" },
    });
    const res = await mergeTags(req);

    expect(res.status).toBe(404);
  });

  it("merges tags successfully", async () => {
    mockPrisma.tag.findUnique
      .mockResolvedValueOnce({ id: "t1", name: "SciFi" })
      .mockResolvedValueOnce({ id: "t2", name: "Sci-Fi" });
    mockPrisma.mangaTag.findMany.mockResolvedValue([
      { mangaId: "m1", tagId: "t1" },
    ]);
    mockPrisma.mangaTag.findUnique.mockResolvedValue(null);
    mockPrisma.mangaTag.create.mockResolvedValue({});
    mockPrisma.mangaTag.deleteMany.mockResolvedValue({});
    mockPrisma.tag.delete.mockResolvedValue({});
    mockPrisma.historySnapshot.create.mockResolvedValue({});

    const req = makeRequest("http://localhost:3000/api/tags/merge", {
      method: "POST",
      body: JSON.stringify({ sourceTagId: "t1", targetTagId: "t2" }),
      headers: { "Content-Type": "application/json" },
    });
    const res = await mergeTags(req);
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.data.message).toContain("merged");
  });
});
