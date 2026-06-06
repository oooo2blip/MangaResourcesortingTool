const CHAPTER_PATTERNS: RegExp[] = [
  /Chapter[_\s-]*(\d+(?:\.\d+)?)/i,
  /Ch[_\s.-]*(\d+(?:\.\d+)?)/i,
  /EP[_\s.-]*(\d+(?:\.\d+)?)/i,
  /Vol[_\s.-]*\d+[_\s/\\-]*Ch[_\s.-]*(\d+(?:\.\d+)?)/i,
  /第(\d+(?:\.\d+)?)話/,
  /第(\d+(?:\.\d+)?)话/,
  /(\d+(?:\.\d+)?)$/,
];

export function parseChapterNumber(folderName: string): number | null {
  const baseName = folderName.split("/").pop() || folderName;

  for (const pattern of CHAPTER_PATTERNS) {
    const match = baseName.match(pattern);
    if (match) {
      const num = parseFloat(match[1]);
      if (!isNaN(num) && num >= 0 && num < 100000) {
        return num;
      }
    }
  }

  return null;
}

export function parseSeriesName(
  folderPath: string,
  rootPath: string
): string {
  const relative = folderPath
    .replace(rootPath, "")
    .replace(/^[/\\]+/, "");

  const segments = relative.split(/[/\\]/);
  return segments[0] || "Unknown";
}
