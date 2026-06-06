import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { handleApiError, NotFoundError } from "@/lib/utils/errors";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await prisma.user.findUnique({
      where: { id },
      include: {
        _count: { select: { favorites: true, readingProgress: true } },
      },
    });
    if (!user) throw new NotFoundError("User", id);

    return NextResponse.json({ data: user });
  } catch (error) {
    return handleApiError(error);
  }
}
