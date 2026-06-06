import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

vi.mock("@/lib/db", () => ({
  prisma: {
    pendingRecord: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      count: vi.fn(),
    },
  },
}));

import { GET } from "@/app/api/pending/route";
import { PATCH, DELETE } from "@/app/api/pending/[id]/route";
import { prisma } from "@/lib/db";

const mockPrisma = prisma as unknown as {
  pendingRecord: {
    findMany: ReturnType<typeof vi.fn>;
    findUnique: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
    count: ReturnType<typeof vi.fn>;
  };
};

function makeRequest(url: string, init?: RequestInit): NextRequest {
  return new NextRequest(new URL(url, "http://localhost:3000"), init as never);
}

describe("GET /api/pending", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns open pending records by default", async () => {
    const records = [
      { id: "p1", type: "DUPLICATE", severity: "WARNING", status: "OPEN", title: "Dup" },
    ];
    mockPrisma.pendingRecord.findMany.mockResolvedValue(records);
    mockPrisma.pendingRecord.count.mockResolvedValue(1);

    const req = makeRequest("http://localhost:3000/api/pending");
    const res = await GET(req);
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.data).toHaveLength(1);
    expect(body.meta.total).toBe(1);
  });

  it("filters by type parameter", async () => {
    mockPrisma.pendingRecord.findMany.mockResolvedValue([]);
    mockPrisma.pendingRecord.count.mockResolvedValue(0);

    const req = makeRequest("http://localhost:3000/api/pending?type=DUPLICATE");
    await GET(req);

    expect(mockPrisma.pendingRecord.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ type: "DUPLICATE" }),
      })
    );
  });
});

describe("PATCH /api/pending/[id]", () => {
  beforeEach(() => vi.clearAllMocks());

  it("resolves a pending record", async () => {
    mockPrisma.pendingRecord.findUnique.mockResolvedValue({ id: "p1", status: "OPEN" });
    mockPrisma.pendingRecord.update.mockResolvedValue({
      id: "p1",
      status: "RESOLVED",
      resolvedAt: new Date(),
    });

    const req = makeRequest("http://localhost:3000/api/pending/p1", {
      method: "PATCH",
      body: JSON.stringify({ action: "resolve" }),
      headers: { "Content-Type": "application/json" },
    });
    const params = Promise.resolve({ id: "p1" });
    const res = await PATCH(req, { params });
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.data.status).toBe("RESOLVED");
  });

  it("dismisses a pending record", async () => {
    mockPrisma.pendingRecord.findUnique.mockResolvedValue({ id: "p1", status: "OPEN" });
    mockPrisma.pendingRecord.update.mockResolvedValue({
      id: "p1",
      status: "DISMISSED",
      resolvedAt: new Date(),
    });

    const req = makeRequest("http://localhost:3000/api/pending/p1", {
      method: "PATCH",
      body: JSON.stringify({ action: "dismiss" }),
      headers: { "Content-Type": "application/json" },
    });
    const params = Promise.resolve({ id: "p1" });
    const res = await PATCH(req, { params });
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.data.status).toBe("DISMISSED");
  });

  it("returns 404 when record not found", async () => {
    mockPrisma.pendingRecord.findUnique.mockResolvedValue(null);

    const req = makeRequest("http://localhost:3000/api/pending/nonexistent", {
      method: "PATCH",
      body: JSON.stringify({ action: "resolve" }),
      headers: { "Content-Type": "application/json" },
    });
    const params = Promise.resolve({ id: "nonexistent" });
    const res = await PATCH(req, { params });

    expect(res.status).toBe(404);
  });

  it("returns 400 for invalid action", async () => {
    const req = makeRequest("http://localhost:3000/api/pending/p1", {
      method: "PATCH",
      body: JSON.stringify({ action: "invalid" }),
      headers: { "Content-Type": "application/json" },
    });
    const params = Promise.resolve({ id: "p1" });
    const res = await PATCH(req, { params });

    expect(res.status).toBe(400);
  });
});

describe("DELETE /api/pending/[id]", () => {
  beforeEach(() => vi.clearAllMocks());

  it("deletes a pending record", async () => {
    mockPrisma.pendingRecord.delete.mockResolvedValue({ id: "p1" });

    const req = makeRequest("http://localhost:3000/api/pending/p1", {
      method: "DELETE",
    });
    const params = Promise.resolve({ id: "p1" });
    const res = await DELETE(req, { params });
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.success).toBe(true);
  });
});
