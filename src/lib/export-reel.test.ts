import JSZip from "jszip";
import { expect, test } from "vitest";
import { seed } from "../data";
import {
  buildSavedPdf,
  deckPptxBytes,
  exportCard,
  safeFilename,
} from "./export-reel";

test("export card uses the reel headline, quote, speaker, and study", () => {
  const card = exportCard(seed[0], "data:image/jpeg;base64,abc");
  expect(card.headline).toBe(seed[0].title);
  expect(card.quote).toContain("couch");
  expect(card.speaker).toBe("Participant");
  expect(card.study).toBe("Checkout interviews");
  expect(card.studyBg).toMatch(/^#[0-9A-F]{6}$/);
  expect(card.studyFg).toBe("#FFFFFF");
  expect(card.image).toContain("data:image/jpeg");
});

test("a reel without a curly quote exports no quote", () => {
  const card = exportCard({
    ...seed[0],
    detail: "No quotation in this finding.",
  });
  expect(card.quote).toBe("");
  expect(card.speaker).toBe("");
});

test("saved digest is a PDF", async () => {
  const bytes = await buildSavedPdf([exportCard(seed[0]), exportCard(seed[1])]);
  expect(String.fromCharCode(...bytes.slice(0, 4))).toBe("%PDF");
  expect(bytes.byteLength).toBeGreaterThan(400);
});

test("filenames stay short and safe", () => {
  expect(safeFilename("Customers want to see the total cost earlier")).toBe(
    "customers-want-to-see-the-total-cost-earlier",
  );
});

test("deck export is a PowerPoint file with curated photos and no reel stills", async () => {
  const bytes = await deckPptxBytes(
    "Board readout",
    [
      {
        ...exportCard(seed[0], "data:image/jpeg;base64,abc"),
        stats: {
          saves: 2,
          heard: 5,
          comments: 3,
          agree: 4,
          surprised: 1,
          pushBack: 0,
          questions: 1,
          actions: 1,
          notes: 1,
        },
        heardScope: "team",
        saveScope: "account",
      },
      exportCard(seed[1]),
    ],
    new Date("2026-12-30T12:00:00Z"),
  );
  expect(String.fromCharCode(bytes[0], bytes[1])).toBe("PK");
  expect(bytes.byteLength).toBeGreaterThan(2000);
  const zip = await JSZip.loadAsync(bytes);
  const names = Object.keys(zip.files);
  const media = names.filter((name) =>
    /^ppt\/media\/.+\.(png|jpe?g|gif|webp)$/i.test(name),
  );
  expect(media.length).toBeGreaterThan(0);
  const packed = await Promise.all(
    media.map(async (name) => zip.files[name].async("uint8array")),
  );
  expect(packed.some((bytes) => bytes.byteLength < 80)).toBe(false);
  const notes = await zip.files["ppt/notesSlides/notesSlide1.xml"]?.async("string");
  expect(notes).toContain("Cristian Pedroso");
  expect(notes).toContain("pexels.com");
  expect(names.some((name) => name.includes("ppt/charts/chart"))).toBe(true);
});
