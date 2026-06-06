import { describe, it, expect } from "vitest";
import { parseChapterNumber, parseSeriesName } from "@/lib/import/parser";

describe("parseChapterNumber", () => {
  it("parses 'Chapter 001' format", () => {
    expect(parseChapterNumber("Chapter 001")).toBe(1);
    expect(parseChapterNumber("Chapter 42")).toBe(42);
    expect(parseChapterNumber("Chapter_100")).toBe(100);
  });

  it("parses 'Ch.X' format", () => {
    expect(parseChapterNumber("Ch.10")).toBe(10);
    expect(parseChapterNumber("Ch-5")).toBe(5);
    expect(parseChapterNumber("Ch 99")).toBe(99);
  });

  it("parses decimal chapter numbers", () => {
    expect(parseChapterNumber("Chapter 10.5")).toBe(10.5);
    expect(parseChapterNumber("Ch.3.5")).toBe(3.5);
  });

  it("parses 'EP' format", () => {
    expect(parseChapterNumber("EP01")).toBe(1);
    expect(parseChapterNumber("EP.15")).toBe(15);
  });

  it("parses volume+chapter format", () => {
    expect(parseChapterNumber("Vol.2 Ch.15")).toBe(15);
    expect(parseChapterNumber("Vol01-Ch003")).toBe(3);
  });

  it("parses Japanese format", () => {
    expect(parseChapterNumber("第1話")).toBe(1);
    expect(parseChapterNumber("第100话")).toBe(100);
  });

  it("parses bare numbers", () => {
    expect(parseChapterNumber("001")).toBe(1);
    expect(parseChapterNumber("42")).toBe(42);
    expect(parseChapterNumber("100")).toBe(100);
  });

  it("returns null for unparseable names", () => {
    expect(parseChapterNumber("extras")).toBeNull();
    expect(parseChapterNumber("omake")).toBeNull();
    expect(parseChapterNumber("bonus-content")).toBeNull();
  });
});

describe("parseSeriesName", () => {
  it("extracts first directory as series name", () => {
    expect(parseSeriesName("/manga/One Piece/Ch001", "/manga")).toBe("One Piece");
    expect(parseSeriesName("/data/Naruto/100", "/data")).toBe("Naruto");
  });

  it("handles trailing slashes", () => {
    expect(parseSeriesName("/manga/Bleach/001/", "/manga")).toBe("Bleach");
  });
});
