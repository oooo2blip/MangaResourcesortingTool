import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { handleApiError } from "@/lib/utils/errors";

export async function GET(request: NextRequest) {
  try {
    const entityType = request.nextUrl.searchParams.get("entityType");
    const entityId = request.nextUrl.searchParams.get("entityId");
    const mangaId = request.nextUrl.searchParams.get("mangaId");
    const page = Math.max(Number(request.nextUrl.searchParams.get("page") ?? "1"), 1);
    const limit = Math.min(Number(request.nextUrl.searchParams.get("limit") ?? "50"), 100);

    const where: Record<string, unknown> = {};
    if (entityType) where.entityType = entityType;
    if (entityId) where.entityId = entityId;
    if (mangaId) where.mangaId = mangaId;

    const [snapshots, total] = await Promise.all([
      prisma.historySnapshot.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.historySnapshot.count({ where }),
    ]);

    return NextResponse.json({
      data: snapshots,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
