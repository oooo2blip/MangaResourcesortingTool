import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

vi.mock("@/lib/db", () => ({
  prisma: {
    importJob: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      count: vi.fn(),
    },
    historySnapshot: { create: vi.fn() },
  },
}));

vi.mock("@/lib/import/processor", () => ({
  processImportJob: vi.fn().mockResolvedValue(undefined),
}));

import { GET, POST } from "@/app/api/import/route";
import { prisma } from "@/lib/db";

const mockPrisma = prisma as unknown as {
  importJob: {
    findMany: ReturnType<typeof vi.fn>;
    findFirst: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    count: ReturnType<typeof vi.fn>;
  };
};

function makeRequest(url: string, init?: RequestInit): NextRequest {
  return new NextRequest(new URL(url, "http://localhost:3000"), init as never);
}

describe("GET /api/import", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns paginated import jobs", async () => {
    const jobs = [
      { id: "j1", sourcePath: "/manga", status: "COMPLETED", _count: { items: 10, pendingRecords: 2 } },
    ];
    mockPrisma.importJob.findMany.mockResolvedValue(jobs);
    mockPrisma.importJob.count.mockResolvedValue(1);

    const req = makeRequest("http://localhost:3000/api/import");
    const res = await GET(req);
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.data).toHaveLength(1);
    expect(body.meta.total).toBe(1);
  });
});

describe("POST /api/import", () => {
  beforeEach(() => vi.clearAllMocks());

  it("creates import job and returns 201", async () => {
    mockPrisma.importJob.findFirst.mockResolvedValue(null);
    mockPrisma.importJob.create.mockResolvedValue({
      id: "new-job",
      sourcePath: "/manga/library",
      status: "PENDING",
    });

    const req = makeRequest("http://localhost:3000/api/import", {
      method: "POST",
      body: JSON.stringify({ sourcePath: "/manga/library" }),
      headers: { "Content-Type": "application/json" },
    });
    const res = await POST(req);
    const body = await res.json();

    expect(res.status).toBe(201);
    expect(body.data.sourcePath).toBe("/manga/library");
    expect(body.data.status).toBe("PENDING");
  });

  it("returns 409 when active job exists for same path", async () => {
    mockPrisma.importJob.findFirst.mockResolvedValue({
      id: "existing-job",
      sourcePath: "/manga/library",
      status: "PROCESSING",
    });

    const req = makeRequest("http://localhost:3000/api/import", {
      method: "POST",
      body: JSON.stringify({ sourcePath: "/manga/library" }),
      headers: { "Content-Type": "application/json" },
    });
    const res = await POST(req);
    const body = await res.json();

    expect(res.status).toBe(409);
    expect(body.error).toContain("already in progress");
    expect(body.code).toBe("CONFLICT");
  });

  it("allows re-import after previous job completed", async () => {
    mockPrisma.importJob.findFirst.mockResolvedValue(null);
    mockPrisma.importJob.create.mockResolvedValue({
      id: "new-job-2",
      sourcePath: "/manga/library",
      status: "PENDING",
    });

    const req = makeRequest("http://localhost:3000/api/import", {
      method: "POST",
      body: JSON.stringify({ sourcePath: "/manga/library" }),
      headers: { "Content-Type": "application/json" },
    });
    const res = await POST(req);

    expect(res.status).toBe(201);
  });

  it("returns 400 for missing sourcePath", async () => {
    const req = makeRequest("http://localhost:3000/api/import", {
      method: "POST",
      body: JSON.stringify({}),
      headers: { "Content-Type": "application/json" },
    });
    const res = await POST(req);

    expect(res.status).toBe(400);
  });

  it("returns 400 for empty sourcePath", async () => {
    const req = makeRequest("http://localhost:3000/api/import", {
      method: "POST",
      body: JSON.stringify({ sourcePath: "" }),
      headers: { "Content-Type": "application/json" },
    });
    const res = await POST(req);

    expect(res.status).toBe(400);
  });
});
