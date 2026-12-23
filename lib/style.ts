/** Black or white, whichever is easier to read on the given #rrggbb colour. */
export function readableOn(hex: string) {
  const channel = (start: number) => {
    const value = parseInt(hex.slice(start, start + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  const luminance = 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
  return 1.05 / (luminance + 0.05) >= (luminance + 0.05) / 0.05 ? "#ffffff" : "#0a0a0c";
}

export function formatPrice(cents: number | null, currency: string) {
  if (cents === null) return "Ask for a price";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100);
}

/** Splits a line so its ending can be set in grey: after the first sentence, or the last few words of a long one. */
export function splitTone(text: string): [string, string] {
  const sentence = text.match(/^(.+?[.!?])\s+(.+)$/s);
  if (sentence) return [sentence[1], sentence[2]];
  const words = text.trim().split(/\s+/);
  return words.length < 7 ? [text, ""] : [words.slice(0, -4).join(" "), words.slice(-4).join(" ")];
}

const WIDE = /[mwMW@]/;
const NARROW = /[iljtfrI.,'’ ]/;

/** Rough width of a line of Archivo in em, so a name of any length can fill the cover without spilling over. */
export function textWidth(text: string) {
  return [...text].reduce((sum, letter) => {
    if (WIDE.test(letter)) return sum + 0.84;
    if (NARROW.test(letter)) return sum + 0.3;
    return sum + (letter === letter.toLowerCase() ? 0.53 : 0.66);
  }, 0);
}
