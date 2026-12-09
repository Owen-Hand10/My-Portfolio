import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const oneDay = 60 * 60 * 24;

function secret() {
  const value = process.env.GALLERY_ACCESS_SECRET;
  if (!value || value.length < 32) {
    throw new Error("GALLERY_ACCESS_SECRET must be set to a random value of at least 32 characters.");
  }
  return value;
}

export function createGalleryTicket(galleryId: string) {
  const payload = Buffer.from(JSON.stringify({
    galleryId,
    expiresAt: Math.floor(Date.now() / 1000) + oneDay,
    nonce: randomBytes(12).toString("base64url"),
  })).toString("base64url");
  const signature = createHmac("sha256", secret()).update(payload).digest("base64url");
  return { value: `${payload}.${signature}`, maxAge: oneDay };
}

export function verifyGalleryTicket(ticket: string | undefined, galleryId: string) {
  if (!ticket) return false;
  const [payload, signature] = ticket.split(".");
  if (!payload || !signature) return false;

  const expected = createHmac("sha256", secret()).update(payload).digest();
  let actual: Buffer;
  try {
    actual = Buffer.from(signature, "base64url");
  } catch {
    return false;
  }
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return false;

  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      galleryId?: string;
      expiresAt?: number;
      nonce?: string;
    };
    return data.galleryId === galleryId
      && typeof data.expiresAt === "number"
      && data.expiresAt > Math.floor(Date.now() / 1000)
      && typeof data.nonce === "string";
  } catch {
    return false;
  }
}
