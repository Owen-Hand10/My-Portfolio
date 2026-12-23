type Sized = { size: number };

const MB = 1024 * 1024;

/** One ZIP. Small enough to finish on a slow connection before the web host ends the request. */
export const ZIP_PART = { bytes: 150 * MB, count: 100 };
/** What a phone is handed at once. More could run the browser out of memory. */
export const PHONE_PART = { bytes: 120 * MB, count: 10 };

/** Splits photos, in order, into groups within the limits. A photo that is too large by itself gets its own group. */
export function splitParts<T extends Sized>(photos: T[], limit: { bytes: number; count: number }): T[][] {
  const parts: T[][] = [];
  let bytes = 0;
  for (const photo of photos) {
    const last = parts.at(-1);
    if (!last || last.length >= limit.count || bytes + photo.size > limit.bytes) {
      parts.push([photo]);
      bytes = photo.size;
    } else {
      last.push(photo);
      bytes += photo.size;
    }
  }
  return parts;
}

/** A file name from a title: "Ama, late summer" becomes "ama-late-summer". */
export function fileName(title: string, fallback: string) {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || fallback;
}
