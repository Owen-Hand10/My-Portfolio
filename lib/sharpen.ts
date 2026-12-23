import sharp from "sharp";

/** A stored photograph at one width, sharpened for the screen the way a photo editor does on export. */
export async function pictureAt(stored: ArrayBuffer, width: number) {
  const picture = await sharp(stored)
    .resize({ width, withoutEnlargement: true, kernel: "lanczos3" })
    .sharpen({ sigma: 0.5, m1: 0.6, m2: 2 })
    .webp({ quality: 90, smartSubsample: true, effort: 3 })
    .toBuffer();
  return new Uint8Array(picture);
}
