import { AREA_IDS, isAreaId, motifById, type AreaId } from "./areas";

// What a share card shows, and how a request for one is checked. The card is
// drawn on the server, but the request is a POST body, never a URL, so
// nothing the person chose to show ends up in a link or a log of links.

export type CardFormat = "portrait" | "square" | "board";

export interface CardData {
  format: CardFormat;
  /** "Your 2027", "Your year ahead". */
  subject: string;
  lead: AreaId;
  corner: AreaId;
  scores: Partial<Record<AreaId, number>>;
  seeds: Partial<Record<AreaId, number>>;
  /** Only when the person ticked "Show my intentions". */
  intentions: { area: AreaId; text: string }[];
  /** For the board: words and picture ids per part. */
  board: { area: AreaId; words: string[]; images: string[] }[];
}

export const CARD_SIZES: Record<CardFormat, { width: number; height: number }> = {
  portrait: { width: 1080, height: 1920 },
  square: { width: 1080, height: 1080 },
  board: { width: 1080, height: 1350 },
};

function obj(v: unknown): Record<string, unknown> {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

function text(v: unknown, max: number): string {
  return typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "";
}

function numbers(v: unknown, max: number): Partial<Record<AreaId, number>> {
  const src = obj(v);
  const out: Partial<Record<AreaId, number>> = {};
  for (const id of AREA_IDS) {
    const n = src[id];
    if (typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= max) out[id] = Math.round(n);
  }
  return out;
}

export function cleanCardData(raw: unknown): CardData | null {
  const src = obj(raw);
  const format = src.format === "portrait" || src.format === "square" || src.format === "board" ? src.format : null;
  if (!format || !isAreaId(src.lead) || !isAreaId(src.corner)) return null;
  const intentions = (Array.isArray(src.intentions) ? src.intentions : [])
    .map((it) => obj(it))
    .filter((it) => isAreaId(it.area) && text(it.text, 120))
    .slice(0, 4)
    .map((it) => ({ area: it.area as AreaId, text: text(it.text, 120) }));
  const board = (Array.isArray(src.board) ? src.board : [])
    .map((b) => obj(b))
    .filter((b) => isAreaId(b.area))
    .slice(0, 8)
    .map((b) => ({
      area: b.area as AreaId,
      words: (Array.isArray(b.words) ? b.words : []).map((w) => text(w, 32)).filter(Boolean).slice(0, 3),
      images: (Array.isArray(b.images) ? b.images : []).filter((id): id is string => typeof id === "string" && !!motifById(id)).slice(0, 3),
    }));
  return {
    format,
    subject: text(src.subject, 40) || "Your year",
    lead: src.lead,
    corner: src.corner,
    scores: numbers(src.scores, 10),
    seeds: numbers(src.seeds, 5),
    intentions,
    board,
  };
}
