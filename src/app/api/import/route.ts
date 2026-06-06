import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { handleApiError, ConflictError } from "@/lib/utils/errors";
import { startImportSchema } from "@/lib/validators/import";
import { processImportJob } from "@/lib/import/processor";

export async function GET(request: NextRequest) {
  try {
    const limit = Math.min(
      Number(request.nextUrl.searchParams.get("limit") ?? "20"),
      100
    );
    const page = Math.max(Number(request.nextUrl.searchParams.get("page") ?? "1"), 1);

    const [jobs, total] = await Promise.all([
      prisma.importJob.findMany({
        orderBy: { createdAt: "desc" },
        take: limit,
        skip: (page - 1) * limit,
        include: { _count: { select: { items: true, pendingRecords: true } } },
      }),
      prisma.importJob.count(),
    ]);

    return NextResponse.json({
      data: jobs,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const input = startImportSchema.parse(body);

    // Pre-check: reject if an active job already exists for this path
    const activeJob = await prisma.importJob.findFirst({
      where: {
        sourcePath: input.sourcePath,
        status: { in: ["PENDING", "SCANNING", "PROCESSING"] },
      },
    });

    if (activeJob) {
      throw new ConflictError(
        `Import already in progress for path "${input.sourcePath}" (job ${activeJob.id}, status: ${activeJob.status})`
      );
    }

    const job = await prisma.importJob.create({
      data: {
        sourcePath: input.sourcePath,
        status: "PENDING",
        metadata: input.options as object,
      },
    });

    // Process asynchronously (non-blocking)
    processImportJob(job.id).catch((err) =>
      console.error(`Import job ${job.id} failed:`, err)
    );

    return NextResponse.json({ data: job }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
