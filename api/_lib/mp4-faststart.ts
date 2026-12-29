/**
 * Dependency-free qt-faststart: move `moov` before `mdat` and bump stco/co64
 * chunk offsets by the moov size. Returns the input unchanged when already
 * faststart or when parsing fails.
 */

type Box = {
  type: string;
  offset: number;
  size: number;
  header: number;
};

const CONTAINERS = new Set([
  "moov",
  "trak",
  "mdia",
  "minf",
  "stbl",
  "edts",
  "dinf",
  "udta",
  "mvex",
  "moof",
  "traf",
  "mfra",
  "skip",
  "meta",
]);

function readBoxes(
  buf: Uint8Array,
  start: number,
  end: number,
): Box[] | null {
  const boxes: Box[] = [];
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  let offset = start;
  while (offset + 8 <= end) {
    let size = view.getUint32(offset);
    const type = String.fromCharCode(
      buf[offset + 4]!,
      buf[offset + 5]!,
      buf[offset + 6]!,
      buf[offset + 7]!,
    );
    let header = 8;
    if (size === 1) {
      if (offset + 16 > end) return null;
      const large = view.getBigUint64(offset + 8);
      if (large > BigInt(Number.MAX_SAFE_INTEGER)) return null;
      size = Number(large);
      header = 16;
    } else if (size === 0) {
      size = end - offset;
    }
    if (size < header || offset + size > end) return null;
    boxes.push({ type, offset, size, header });
    offset += size;
  }
  if (offset !== end) return null;
  return boxes;
}

function patchChunkOffsets(
  moov: Uint8Array,
  start: number,
  end: number,
  delta: number,
): boolean {
  const boxes = readBoxes(moov, start, end);
  if (!boxes) return false;
  const view = new DataView(moov.buffer, moov.byteOffset, moov.byteLength);
  const bump = BigInt(delta);

  for (const box of boxes) {
    const body = box.offset + box.header;
    const stop = box.offset + box.size;
    if (box.type === "stco") {
      if (stop - body < 8) return false;
      const count = view.getUint32(body + 4);
      if (body + 8 + count * 4 > stop) return false;
      for (let i = 0; i < count; i++) {
        const at = body + 8 + i * 4;
        view.setUint32(at, view.getUint32(at) + delta);
      }
      continue;
    }
    if (box.type === "co64") {
      if (stop - body < 8) return false;
      const count = view.getUint32(body + 4);
      if (body + 8 + count * 8 > stop) return false;
      for (let i = 0; i < count; i++) {
        const at = body + 8 + i * 8;
        view.setBigUint64(at, view.getBigUint64(at) + bump);
      }
      continue;
    }
    if (!CONTAINERS.has(box.type)) continue;
    let child = body;
    // `meta` is a FullBox in ISO BMFF; children follow version/flags.
    if (box.type === "meta") child += 4;
    if (child > stop) return false;
    if (child < stop && !patchChunkOffsets(moov, child, stop, delta))
      return false;
  }
  return true;
}

/** Top-level box type order for diagnostics and tests. */
export function mp4TopLevelOrder(buf: Uint8Array): string[] | null {
  const boxes = readBoxes(buf, 0, buf.length);
  return boxes ? boxes.map((box) => box.type) : null;
}

/**
 * If `moov` follows `mdat`, rewrite so `moov` precedes `mdat` and fix chunk
 * offsets. Otherwise return `input` (including on parse errors).
 */
export function ensureFaststart(input: Uint8Array): Uint8Array {
  try {
    const top = readBoxes(input, 0, input.length);
    if (!top) return input;
    const moov = top.find((box) => box.type === "moov");
    const mdat = top.find((box) => box.type === "mdat");
    if (!moov || !mdat) return input;
    if (moov.offset < mdat.offset) return input;

    const moovCopy = input.slice(moov.offset, moov.offset + moov.size);
    if (!patchChunkOffsets(moovCopy, moov.header, moovCopy.length, moov.size))
      return input;

    const out = new Uint8Array(input.length);
    let write = 0;
    let placed = false;
    for (const box of top) {
      if (box.type === "moov") continue;
      if (box.type === "mdat" && !placed) {
        out.set(moovCopy, write);
        write += moovCopy.length;
        placed = true;
      }
      out.set(input.subarray(box.offset, box.offset + box.size), write);
      write += box.size;
    }
    if (!placed || write !== out.length) return input;
    return out;
  } catch {
    return input;
  }
}
