import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { handleApiError } from "@/lib/utils/errors";
import { z } from "zod";

const tagQuerySchema = z.object({
  category: z.enum(["GENRE", "THEME", "DEMOGRAPHIC", "CONTENT_WARNING"]).optional(),
});

export async function GET(request: NextRequest) {
  try {
    const searchParams = Object.fromEntries(request.nextUrl.searchParams);
    const query = tagQuerySchema.parse(searchParams);

    const tags = await prisma.tag.findMany({
      where: query.category ? { category: query.category } : undefined,
      include: { _count: { select: { manga: true } } },
      orderBy: { name: "asc" },
    });

    return NextResponse.json({ data: tags });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const input = z
      .object({
        name: z.string().min(1).max(100),
        category: z.enum(["GENRE", "THEME", "DEMOGRAPHIC", "CONTENT_WARNING"]).default("GENRE"),
      })
      .parse(body);

    const tag = await prisma.tag.create({ data: input });
    return NextResponse.json({ data: tag }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
