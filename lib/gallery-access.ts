import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const oneDay = 60 * 60 * 24;

function secret() {
  const value = process.env.GALLERY_ACCESS_SECRET;
  if (value) {
    if (value.length < 32) throw new Error("GALLERY_ACCESS_SECRET must be at least 32 random characters.");
    return value;
  }
  // Without one, derive it from the server key that galleries need anyway.
  const serverKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serverKey) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set.");
  return createHmac("sha256", serverKey).update("gallery-access-ticket").digest("hex");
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
