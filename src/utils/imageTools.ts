export const OCR_MAX_WIDTH = 1600;

export interface Dimensions {
  width: number;
  height: number;
}

export function computeDownscaledDimensions(
  width: number,
  height: number,
  maxWidth = OCR_MAX_WIDTH
): Dimensions {
  if (width <= 0 || height <= 0) return { width: 1, height: 1 };
  if (width <= maxWidth) return { width: Math.round(width), height: Math.round(height) };
  const ratio = maxWidth / width;
  return {
    width: Math.round(maxWidth),
    height: Math.max(1, Math.round(height * ratio)),
  };
}

/**
 * Downscales an image onto an offscreen canvas (max width 1600px) and applies
 * grayscale + gentle contrast boost to speed up Tesseract.js OCR and prevent
 * mobile OOM crashes.
 */
export async function preprocessImageForOcr(blob: Blob): Promise<HTMLCanvasElement> {
  const bitmap = await loadImageElement(blob);
  const { width, height } = computeDownscaledDimensions(
    bitmap.naturalWidth || bitmap.width,
    bitmap.naturalHeight || bitmap.height,
    OCR_MAX_WIDTH
  );

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('Canvas 2D context is unavailable.');
  }

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(bitmap, 0, 0, width, height);

  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;
  const contrast = 1.25;
  for (let i = 0; i < data.length; i += 4) {
    const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    const boosted = Math.max(0, Math.min(255, (gray - 128) * contrast + 128));
    data[i] = boosted;
    data[i + 1] = boosted;
    data[i + 2] = boosted;
  }
  ctx.putImageData(imgData, 0, 0);

  return canvas;
}

function loadImageElement(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not decode image for OCR.'));
    };
    img.src = url;
  });
}
