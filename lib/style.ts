const channels = (hex: string) => [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));

function luminance(hex: string) {
  const [red, green, blue] = channels(hex).map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

/** Contrast between two #rrggbb colours, from 1 to 21. Text needs 4.5. */
export function contrast(one: string, other: string) {
  const [low, high] = [luminance(one), luminance(other)].sort((a, b) => a - b);
  return (high + 0.05) / (low + 0.05);
}

/** Black or white, whichever is easier to read on the given #rrggbb colour. */
export function readableOn(hex: string) {
  return 1.05 / (luminance(hex) + 0.05) >= (luminance(hex) + 0.05) / 0.05 ? "#ffffff" : "#0a0a0c";
}

/** Two #rrggbb colours blended; `share` is how much of the first one there is, from 0 to 1. */
export function mix(first: string, second: string, share: number) {
  const other = channels(second);
  return `#${channels(first).map((value, index) => Math.round(value * share + other[index] * (1 - share)).toString(16).padStart(2, "0")).join("")}`;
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
