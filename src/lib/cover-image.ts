/** Read width and height from a PNG or JPEG data URL. */
export function imageSizeFromDataUrl(
  dataUrl: string,
): { w: number; h: number } | null {
  const comma = dataUrl.indexOf(",");
  if (comma < 0) return null;
  try {
    const binary = atob(dataUrl.slice(comma + 1));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    if (bytes[0] === 0x89 && bytes[1] === 0x50) {
      const w =
        (bytes[16] << 24) | (bytes[17] << 16) | (bytes[18] << 8) | bytes[19];
      const h =
        (bytes[20] << 24) | (bytes[21] << 16) | (bytes[22] << 8) | bytes[23];
      return w > 0 && h > 0 ? { w, h } : null;
    }
    if (bytes[0] === 0xff && bytes[1] === 0xd8) {
      let i = 2;
      while (i < bytes.length - 8) {
        if (bytes[i] !== 0xff) {
          i += 1;
          continue;
        }
        const marker = bytes[i + 1];
        const size = (bytes[i + 2] << 8) | bytes[i + 3];
        if (marker >= 0xc0 && marker <= 0xc3) {
          const h = (bytes[i + 5] << 8) | bytes[i + 6];
          const w = (bytes[i + 7] << 8) | bytes[i + 8];
          return w > 0 && h > 0 ? { w, h } : null;
        }
        i += 2 + size;
      }
    }
  } catch {
    return null;
  }
  return null;
}

function loadImage(dataUrl: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("image"));
    image.src = dataUrl;
  });
}

/**
 * Cover-crop a still to the slide image box so PowerPoint never stretches it.
 * Falls back to the original data URL when canvas is unavailable.
 */
export async function coverCropDataUrl(
  dataUrl: string,
  boxW: number,
  boxH: number,
) {
  if (typeof document === "undefined") return dataUrl;
  try {
    const image = await loadImage(dataUrl);
    const srcW = image.naturalWidth || image.width;
    const srcH = image.naturalHeight || image.height;
    if (!srcW || !srcH) return dataUrl;
    const target = boxW / boxH;
    const source = srcW / srcH;
    let sx = 0;
    let sy = 0;
    let sw = srcW;
    let sh = srcH;
    if (source > target) {
      sw = srcH * target;
      sx = (srcW - sw) / 2;
    } else if (source < target) {
      sh = srcW / target;
      sy = (srcH - sh) / 2;
    }
    const canvas = document.createElement("canvas");
    const outW = Math.max(1, Math.round(Math.min(srcW, 1400)));
    const outH = Math.max(1, Math.round(outW / target));
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return dataUrl;
    ctx.drawImage(image, sx, sy, sw, sh, 0, 0, outW, outH);
    return canvas.toDataURL("image/jpeg", 0.88);
  } catch {
    return dataUrl;
  }
}
