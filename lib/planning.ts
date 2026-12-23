/** Cards on a planning board. Everything is plain text; pictures are referred to by their portfolio id. */
export type CardKind = "request" | "picture" | "note" | "list" | "plan";
export type CardLine = { text: string; done?: boolean; time?: string };
export type PlanningCard = {
  id: string;
  kind: CardKind;
  /** Left edge and width in percent of the board, top edge in pixels. */
  x: number;
  y: number;
  w: number;
  title: string;
  text: string;
  pictureId?: string;
  lines?: CardLine[];
  /** The card this one is joined to by a line. */
  from?: string;
};

export const MAX_CARDS = 60;
const MAX_LINES = 40;
const KINDS: CardKind[] = ["request", "picture", "note", "list", "plan"];
const clamp = (value: unknown, min: number, max: number) => Math.min(max, Math.max(min, typeof value === "number" && Number.isFinite(value) ? value : min));
const words = (value: unknown, limit: number) => typeof value === "string" ? value.slice(0, limit) : "";
const id = (value: unknown) => typeof value === "string" && /^[\w-]{1,40}$/.test(value) ? value : null;

/** Keeps only known fields within their limits. Returns null when the list as a whole can't be read. */
export function parseCards(value: unknown): PlanningCard[] | null {
  if (!Array.isArray(value) || value.length > MAX_CARDS) return null;
  const cards = value.flatMap((entry): PlanningCard[] => {
    if (!entry || typeof entry !== "object") return [];
    const card = entry as Record<string, unknown>;
    const cardId = id(card.id);
    if (!cardId || !KINDS.includes(card.kind as CardKind)) return [];
    const pictureId = id(card.pictureId);
    const from = id(card.from);
    return [{
      id: cardId,
      kind: card.kind as CardKind,
      x: clamp(card.x, 0, 90),
      y: clamp(card.y, 0, 6000),
      w: clamp(card.w, 10, 60),
      title: words(card.title, 120),
      text: words(card.text, 2000),
      ...(pictureId ? { pictureId } : {}),
      ...(from ? { from } : {}),
      ...(Array.isArray(card.lines) ? {
        lines: card.lines.slice(0, MAX_LINES).map((line: Record<string, unknown> | null) => ({
          text: words(line?.text, 200),
          ...(line?.done === true ? { done: true } : {}),
          ...(typeof line?.time === "string" ? { time: words(line.time, 12) } : {}),
        })),
      } : {}),
    }];
  });
  return cards.length || !value.length ? cards : null;
}

/** The board a new request starts with: the request itself, two of the studio's pictures, and empty lists to fill in. */
export function startingCards(pictureIds: string[]): PlanningCard[] {
  return [
    { id: "request", kind: "request", x: 0, y: 18, w: 26, title: "", text: "" },
    ...(pictureIds[0] ? [{ id: "mood-1", kind: "picture" as const, x: 31, y: 46, w: 36, title: "", text: "", pictureId: pictureIds[0], from: "request" }] : []),
    ...(pictureIds[1] ? [{ id: "mood-2", kind: "picture" as const, x: 73, y: 4, w: 25, title: "", text: "", pictureId: pictureIds[1], from: "mood-1" }] : []),
    { id: "backup", kind: "note", x: 2, y: 430, w: 25, title: "If the weather turns", text: "", from: "request" },
    { id: "shots", kind: "list", x: 32, y: 500, w: 30, title: "Pictures to get", text: "", lines: [{ text: "" }, { text: "" }, { text: "" }], from: pictureIds[0] ? "mood-1" : "request" },
    { id: "day", kind: "plan", x: 67, y: 470, w: 32, title: "On the day", text: "", lines: [{ time: "", text: "Meet" }, { time: "", text: "Shoot" }, { time: "", text: "Wrap" }], from: "shots" },
  ];
}
