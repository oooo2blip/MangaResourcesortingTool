import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { handleApiError } from "@/lib/utils/errors";

export async function GET(request: NextRequest) {
  try {
    const status = request.nextUrl.searchParams.get("status") ?? "OPEN";
    const type = request.nextUrl.searchParams.get("type");
    const page = Math.max(Number(request.nextUrl.searchParams.get("page") ?? "1"), 1);
    const limit = Math.min(Number(request.nextUrl.searchParams.get("limit") ?? "20"), 100);

    const where: Record<string, unknown> = { status };
    if (type) where.type = type;

    const [records, total] = await Promise.all([
      prisma.pendingRecord.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.pendingRecord.count({ where }),
    ]);

    return NextResponse.json({
      data: records,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
