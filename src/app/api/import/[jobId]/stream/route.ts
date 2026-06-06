import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ jobId: string }> }
) {
  const { jobId } = await params;
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (data: object) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
      };

      const interval = setInterval(async () => {
        try {
          const job = await prisma.importJob.findUnique({
            where: { id: jobId },
          });

          if (!job) {
            send({ error: "Job not found" });
            clearInterval(interval);
            controller.close();
            return;
          }

          send({
            status: job.status,
            processed: job.processedItems,
            total: job.totalItems,
            errors: job.errorCount,
          });

          if (job.status === "COMPLETED" || job.status === "FAILED") {
            clearInterval(interval);
            controller.close();
          }
        } catch {
          clearInterval(interval);
          controller.close();
        }
      }, 1000);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
