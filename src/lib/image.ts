/**
 * Size presets, tuned to keep Supabase storage small:
 * - photo: journal and timeline pictures, sharp on a phone screen (about 100–250 KB).
 * - bill: 1568 px is the largest size Claude reads without downscaling, so small print stays legible.
 */
const PRESETS = {
  photo: { maxSide: 1280, maxBytes: 250_000 },
  bill: { maxSide: 1568, maxBytes: 400_000 },
} as const;

/** Shrink a photo before upload so phones don't send 5–10 MB files. Returns a JPEG blob. */
export async function compressImage(file: File, kind: keyof typeof PRESETS = "photo"): Promise<Blob> {
  const { maxSide, maxBytes } = PRESETS[kind];
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Trình duyệt không hỗ trợ xử lý ảnh");
  ctx.fillStyle = "#fff"; // transparent PNGs would otherwise turn black in JPEG
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  const encode = (q: number) =>
    new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Không nén được ảnh"))), "image/jpeg", q),
    );
  // Step quality down until the file fits the budget; detailed photos need a lower setting.
  let blob = await encode(0.78);
  for (const q of [0.68, 0.58, 0.5]) {
    if (blob.size <= maxBytes) break;
    blob = await encode(q);
  }
  return blob;
}

export function blobToDataURL(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}

export async function blobToBase64(blob: Blob): Promise<string> {
  const url = await blobToDataURL(blob);
  return url.slice(url.indexOf(",") + 1);
}
