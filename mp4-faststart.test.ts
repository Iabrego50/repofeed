import { test, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  ensureFaststart,
  mp4TopLevelOrder,
} from "./api/_lib/mp4-faststart";

function u32(n: number) {
  const b = new Uint8Array(4);
  new DataView(b.buffer).setUint32(0, n);
  return b;
}

function fourcc(type: string) {
  return Uint8Array.from(type.split("").map((c) => c.charCodeAt(0)));
}

function concat(...parts: Uint8Array[]) {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

function box(type: string, body: Uint8Array) {
  return concat(u32(8 + body.length), fourcc(type), body);
}

function readStcoOffsets(buf: Uint8Array): number[] {
  const text = Buffer.from(buf).toString("latin1");
  const at = text.indexOf("stco");
  expect(at).toBeGreaterThan(0);
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  // stco type starts at `at`; body = version/flags + count + entries
  const body = at + 4;
  const count = view.getUint32(body + 4);
  const offsets: number[] = [];
  for (let i = 0; i < count; i++) offsets.push(view.getUint32(body + 8 + i * 4));
  return offsets;
}

/** Tiny ftyp + mdat + moov(…stco) used to exercise reorder + offset bump. */
function syntheticNonFaststart() {
  const ftyp = box(
    "ftyp",
    concat(fourcc("isom"), u32(0), fourcc("isom")),
  );
  const mdatBody = new Uint8Array(16).fill(0xab);
  const mdat = box("mdat", mdatBody);
  const chunkOffset = ftyp.length + 8; // first media byte after mdat header
  const stco = box("stco", concat(u32(0), u32(1), u32(chunkOffset)));
  const moov = box(
    "moov",
    box("trak", box("mdia", box("minf", box("stbl", stco)))),
  );
  const file = concat(ftyp, mdat, moov);
  return { file, ftyp, mdat, moov, chunkOffset };
}

test("ensureFaststart reorders moov before mdat and bumps stco", () => {
  const { file, moov, chunkOffset } = syntheticNonFaststart();
  expect(mp4TopLevelOrder(file)).toEqual(["ftyp", "mdat", "moov"]);
  expect(readStcoOffsets(file)).toEqual([chunkOffset]);

  const out = ensureFaststart(file);
  expect(out).not.toBe(file);
  expect(mp4TopLevelOrder(out)).toEqual(["ftyp", "moov", "mdat"]);
  expect(readStcoOffsets(out)).toEqual([chunkOffset + moov.length]);
});

test("ensureFaststart is a no-op when already faststart", () => {
  const { file } = syntheticNonFaststart();
  const once = ensureFaststart(file);
  const twice = ensureFaststart(once);
  expect(twice).toBe(once);
  expect(mp4TopLevelOrder(twice)).toEqual(["ftyp", "moov", "mdat"]);
});

test("ensureFaststart returns original on garbage input", () => {
  const bad = new Uint8Array([1, 2, 3, 4, 5]);
  expect(ensureFaststart(bad)).toBe(bad);
});

test("public/story clips are already faststart (no-op)", () => {
  for (const name of ["reel-1.mp4", "reel-2.mp4", "reel-3.mp4"]) {
    const bytes = new Uint8Array(readFileSync(join("public/story", name)));
    const order = mp4TopLevelOrder(bytes);
    expect(order, name).not.toBeNull();
    const moov = order!.indexOf("moov");
    const mdat = order!.indexOf("mdat");
    expect(moov).toBeGreaterThanOrEqual(0);
    expect(mdat).toBeGreaterThanOrEqual(0);
    expect(moov).toBeLessThan(mdat);
    const out = ensureFaststart(bytes);
    expect(out).toBe(bytes);
  }
});
