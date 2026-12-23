import "server-only";

import { RequestError, text } from "@/lib/studio-member";

export const readSession = (body: Record<string, unknown>) => {
  const title = text(body.title, 80);
  const currency = text(body.currency, 3).toUpperCase();
  const price = text(body.price, 12).replace(/[,\s]/g, "");
  if (!title) throw new RequestError("Give the session a name.", 400);
  if (!/^[A-Z]{3}$/.test(currency)) throw new RequestError("Pick a currency.", 400);
  if (price && !/^\d{1,7}(\.\d{1,2})?$/.test(price)) throw new RequestError("Write the price as a number, like 420 or 420.50.", 400);
  return {
    title,
    description: text(body.description, 300) || null,
    duration_label: text(body.duration, 60) || null,
    price_cents: price ? Math.round(Number(price) * 100) : null,
    currency,
    status: body.visible === false ? "draft" : "published",
  };
};
