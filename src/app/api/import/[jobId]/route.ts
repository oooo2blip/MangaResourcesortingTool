import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { handleApiError, NotFoundError } from "@/lib/utils/errors";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ jobId: string }> }
) {
  try {
    const { jobId } = await params;
    const job = await prisma.importJob.findUnique({
      where: { id: jobId },
      include: {
        _count: { select: { items: true, pendingRecords: true } },
        pendingRecords: { where: { status: "OPEN" }, take: 50 },
      },
    });

    if (!job) throw new NotFoundError("ImportJob", jobId);

    return NextResponse.json({ data: job });
  } catch (error) {
    return handleApiError(error);
  }
}
