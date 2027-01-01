export interface DitherResult {
  /** Transparent PNG data URL with crisp 1-bit monochrome ink dots */
  ditheredDataUrl: string;
  /** Compact resized JPEG source data URL for live contrast re-dithering */
  sourceDataUrl: string;
  width: number;
  height: number;
}

const DEFAULT_MAX_WIDTH = 262;
const DEFAULT_MAX_HEIGHT = 280;
const SOURCE_MAX_DIM = 420;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not load image."));
    img.src = src;
  });
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.readAsDataURL(file);
  });
}

/**
 * Downscales an image source to a compact reusable data URL so live contrast
 * adjustments stay instantaneous in the browser with no backend calls.
 */
export async function prepareSourceImage(file: File): Promise<string> {
  const rawUrl = await fileToDataUrl(file);
  const img = await loadImage(rawUrl);

  const scale = Math.min(
    1,
    SOURCE_MAX_DIM / Math.max(1, img.naturalWidth),
    SOURCE_MAX_DIM / Math.max(1, img.naturalHeight),
  );
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable.");

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);

  return canvas.toDataURL("image/jpeg", 0.88);
}

/**
 * Runs client-side Floyd-Steinberg 1-bit error-diffusion dithering on an
 * offscreen Canvas, producing a crisp transparent-background monochrome PNG
 * ready for dot-matrix thermal printing on any paper stock.
 */
export async function ditherImageFloydSteinberg(
  sourceDataUrl: string,
  contrast = 20,
  maxWidth = DEFAULT_MAX_WIDTH,
  maxHeight = DEFAULT_MAX_HEIGHT,
): Promise<DitherResult> {
  const img = await loadImage(sourceDataUrl);

  const scale = Math.min(
    1,
    maxWidth / Math.max(1, img.naturalWidth),
    maxHeight / Math.max(1, img.naturalHeight),
  );
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canvas 2D context unavailable.");

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);

  const imageData = ctx.getImageData(0, 0, w, h);
  const data = imageData.data;

  // Contrast factor (-50..+100 mapped cleanly to classic linear contrast formula)
  const c = Math.max(-50, Math.min(100, contrast));
  const factor = (259 * (c + 255)) / (255 * (259 - c));

  const lum = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const r = data[i * 4];
    const g = data[i * 4 + 1];
    const b = data[i * 4 + 2];
    const gray = 0.299 * r + 0.587 * g + 0.114 * b;
    const adjusted = factor * (gray - 128) + 128;
    lum[i] = Math.max(0, Math.min(255, adjusted));
  }

  // Floyd-Steinberg error diffusion
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      const oldPixel = lum[idx];
      const newPixel = oldPixel < 128 ? 0 : 255;
      const err = oldPixel - newPixel;
      lum[idx] = newPixel;

      if (x + 1 < w) {
        lum[idx + 1] += (err * 7) / 16;
      }
      if (y + 1 < h) {
        if (x > 0) {
          lum[idx + w - 1] += (err * 3) / 16;
        }
        lum[idx + w] += (err * 5) / 16;
        if (x + 1 < w) {
          lum[idx + w + 1] += (err * 1) / 16;
        }
      }
    }
  }

  // Write black ink dots with transparent background so any stock shows through
  for (let i = 0; i < w * h; i++) {
    const isInk = lum[i] < 128;
    const p = i * 4;
    if (isInk) {
      data[p] = 20;
      data[p + 1] = 19;
      data[p + 2] = 17;
      data[p + 3] = 242;
    } else {
      data[p] = 0;
      data[p + 1] = 0;
      data[p + 2] = 0;
      data[p + 3] = 0;
    }
  }

  ctx.putImageData(imageData, 0, 0);

  return {
    ditheredDataUrl: canvas.toDataURL("image/png"),
    sourceDataUrl,
    width: w,
    height: h,
  };
}
