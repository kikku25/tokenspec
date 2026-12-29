import { hexToOklch, rgbToHex } from '../color';
import { MAX_IMPORT_IMAGE_BYTES } from './types';

export interface ExtractedSwatch {
  hex: string;
  weight: number;
  chroma: number;
}

const ALLOWED_IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);

/**
 * Deterministic seeded k-means palette extraction on an offscreen <canvas>.
 * 100% client-side — the image never leaves the user's browser.
 */
export async function extractPaletteFromImageFile(file: File): Promise<ExtractedSwatch[]> {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error('Unsupported image format. Use PNG, JPEG, WebP, or GIF.');
  }
  if (file.size > MAX_IMPORT_IMAGE_BYTES) {
    throw new Error('Image exceeds 10 MB limit.');
  }

  const bitmap = await createImageBitmap(file);
  try {
    const maxDim = 96;
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable.');
    ctx.drawImage(bitmap, 0, 0, width, height);
    const { data } = ctx.getImageData(0, 0, width, height);

    const pixels: Array<[number, number, number]> = [];
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3]! < 180) continue;
      pixels.push([data[i]!, data[i + 1]!, data[i + 2]!]);
    }
    if (pixels.length === 0) {
      throw new Error('No opaque pixels found in image.');
    }

    const k = Math.min(8, pixels.length);
    const centroids: Array<[number, number, number]> = [];
    const stride = Math.max(1, Math.floor(pixels.length / k));
    for (let i = 0; i < k; i++) {
      const p = pixels[(i * stride) % pixels.length]!;
      centroids.push([p[0], p[1], p[2]]);
    }

    const counts = new Array<number>(k).fill(0);
    for (let iter = 0; iter < 8; iter++) {
      const sums = Array.from({ length: k }, () => [0, 0, 0]);
      counts.fill(0);
      for (const [r, g, b] of pixels) {
        let best = 0;
        let bestDist = Infinity;
        for (let c = 0; c < k; c++) {
          const [cr, cg, cb] = centroids[c]!;
          const d = (r - cr) ** 2 + (g - cg) ** 2 + (b - cb) ** 2;
          if (d < bestDist) {
            bestDist = d;
            best = c;
          }
        }
        counts[best]! += 1;
        sums[best]![0]! += r;
        sums[best]![1]! += g;
        sums[best]![2]! += b;
      }
      for (let c = 0; c < k; c++) {
        if (counts[c]! > 0) {
          centroids[c] = [
            sums[c]![0]! / counts[c]!,
            sums[c]![1]! / counts[c]!,
            sums[c]![2]! / counts[c]!,
          ];
        }
      }
    }

    const total = pixels.length;
    const seen = new Set<string>();
    return centroids
      .map((c, idx) => {
        const hex = rgbToHex({ r: c[0], g: c[1], b: c[2] });
        return { hex, weight: (counts[idx] ?? 0) / total, chroma: hexToOklch(hex).C };
      })
      .filter((s) => {
        if (s.weight <= 0 || seen.has(s.hex)) return false;
        seen.add(s.hex);
        return true;
      })
      .sort((a, b) => b.chroma - a.chroma || b.weight - a.weight);
  } finally {
    bitmap.close();
  }
}
