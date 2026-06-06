import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { handleApiError, NotFoundError } from "@/lib/utils/errors";
import { resolvePendingSchema } from "@/lib/validators/import";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const input = resolvePendingSchema.parse(body);

    const record = await prisma.pendingRecord.findUnique({ where: { id } });
    if (!record) throw new NotFoundError("PendingRecord", id);

    const updatedRecord = await prisma.pendingRecord.update({
      where: { id },
      data: {
        status: input.action === "resolve" ? "RESOLVED" : "DISMISSED",
        resolvedAt: new Date(),
      },
    });

    return NextResponse.json({ data: updatedRecord });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    await prisma.pendingRecord.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
