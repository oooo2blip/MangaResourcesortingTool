import { createHash } from "node:crypto";
import { readdir, readFile, stat } from "node:fs/promises";
import { join } from "node:path";

const IMAGE_EXTENSIONS = new Set([
  ".jpg",
  ".jpeg",
  ".png",
  ".gif",
  ".webp",
  ".bmp",
  ".avif",
]);

export function isImageFile(filename: string): boolean {
  const ext = filename.toLowerCase().slice(filename.lastIndexOf("."));
  return IMAGE_EXTENSIONS.has(ext);
}

export async function hashChapterFolder(folderPath: string): Promise<string> {
  const entries = await readdir(folderPath);
  const imageFiles = entries.filter(isImageFile).sort();

  if (imageFiles.length === 0) {
    return createHash("sha256").update(folderPath).digest("hex");
  }

  const sampled: string[] = [];
  sampled.push(imageFiles[0]);
  if (imageFiles.length > 2) {
    sampled.push(imageFiles[Math.floor(imageFiles.length / 2)]);
  }
  if (imageFiles.length > 1) {
    sampled.push(imageFiles[imageFiles.length - 1]);
  }

  const hash = createHash("sha256");
  hash.update(String(imageFiles.length));

  for (const file of sampled) {
    const content = await readFile(join(folderPath, file));
    hash.update(content);
  }

  return hash.digest("hex");
}

export async function getPageCount(folderPath: string): Promise<number> {
  const entries = await readdir(folderPath);
  return entries.filter(isImageFile).length;
}
