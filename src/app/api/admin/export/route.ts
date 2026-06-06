import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { handleApiError } from "@/lib/utils/errors";

export async function GET(request: NextRequest) {
  try {
    const format = request.nextUrl.searchParams.get("format") ?? "json";

    const manga = await prisma.manga.findMany({
      include: {
        chapters: { orderBy: { sortOrder: "asc" }, select: { chapterNumber: true, title: true, pageCount: true, filePath: true } },
        tags: { include: { tag: { select: { name: true, category: true } } } },
        authors: { include: { author: { select: { name: true } } } },
      },
      orderBy: { title: "asc" },
    });

    if (format === "csv") {
      const lines = ["title,status,chapters,tags,authors"];
      for (const m of manga) {
        const tags = m.tags.map((t) => t.tag.name).join(";");
        const authors = m.authors.map((a) => a.author.name).join(";");
        lines.push(`"${m.title}","${m.status}",${m.chapters.length},"${tags}","${authors}"`);
      }
      return new Response(lines.join("\n"), {
        headers: {
          "Content-Type": "text/csv",
          "Content-Disposition": "attachment; filename=manga-catalog.csv",
        },
      });
    }

    return NextResponse.json({ data: manga });
  } catch (error) {
    return handleApiError(error);
  }
}
