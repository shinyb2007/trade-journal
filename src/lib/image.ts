const ACCEPTED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

export function isAcceptedImageFile(file: File): boolean {
  return ACCEPTED_MIME_TYPES.has(file.type);
}

/**
 * Computes the SHA-256 hex digest of the original file bytes in the browser.
 */
export async function computeFileSha256(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export interface DownscaledImageResult {
  base64: string;
  mimeType: string;
  previewUrl: string;
  width: number;
  height: number;
  originalWidth: number;
  originalHeight: number;
}

/**
 * Downscales an image client-side so its longest edge is at most `maxEdge` pixels,
 * returning the base64 payload (without data URL prefix) and preview data URL.
 */
export async function downscaleImageToBase64(
  file: File,
  maxEdge = 1024
): Promise<DownscaledImageResult> {
  if (!isAcceptedImageFile(file)) {
    throw new Error('Unsupported file type. Please upload a JPG, PNG, or WebP image.');
  }

  const objectUrl = URL.createObjectURL(file);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Failed to load image for processing.'));
      image.src = objectUrl;
    });

    const originalWidth = img.naturalWidth || img.width;
    const originalHeight = img.naturalHeight || img.height;
    const longestEdge = Math.max(originalWidth, originalHeight);

    const scale = longestEdge > maxEdge ? maxEdge / longestEdge : 1;
    const targetWidth = Math.max(1, Math.round(originalWidth * scale));
    const targetHeight = Math.max(1, Math.round(originalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context is unavailable in this browser.');
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    const outputMime = file.type;
    const quality = outputMime === 'image/png' ? undefined : 0.9;
    const dataUrl = canvas.toDataURL(outputMime, quality);
    const commaIdx = dataUrl.indexOf(',');
    if (commaIdx === -1) {
      throw new Error('Failed to encode downscaled image as base64.');
    }

    return {
      base64: dataUrl.slice(commaIdx + 1),
      mimeType: outputMime,
      previewUrl: dataUrl,
      width: targetWidth,
      height: targetHeight,
      originalWidth,
      originalHeight,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
