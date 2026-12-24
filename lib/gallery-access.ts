import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { isIPv6 } from "node:net";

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

/** Tells visitors apart when counting password tries, without keeping their network address. */
export function visitorKey(headers: Headers) {
  // Vercel sets these itself, so a visitor can't choose them there.
  let address = headers.get("x-real-ip") ?? headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  // One home or phone usually holds a whole IPv6 /64, so count that as one visitor.
  if (isIPv6(address) && !address.includes(".")) {
    const [start, end = ""] = address.toLowerCase().split("::");
    const head = start.split(":").filter(Boolean);
    const tail = end.split(":").filter(Boolean);
    address = [...head, ...Array<string>(8 - head.length - tail.length).fill("0"), ...tail]
      .slice(0, 4).map((part) => parseInt(part, 16).toString(16)).join(":");
  }
  return createHmac("sha256", secret()).update(`visitor:${address}`).digest("base64url");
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
