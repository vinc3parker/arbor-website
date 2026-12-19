"use client";

import { AREA_IDS } from "./areas";
import type { CardData, CardFormat } from "./card";
import type { YearDraft } from "./draft";
import { focusAreas, resultFor } from "./result";

/** The card's contents from the draft: only what the person chose to show. */
export function cardDataFrom(draft: YearDraft, format: CardFormat): CardData {
  const { lead, corner } = resultFor(draft.scores, draft.seeds);
  const focus = focusAreas(draft.scores, draft.seeds);
  return {
    format,
    subject: draft.period.subject,
    lead,
    corner,
    scores: draft.scores,
    seeds: draft.seeds,
    intentions: draft.shareIntentions
      ? focus
          .map((area) => ({ area, text: draft.intentions[area]?.text?.trim() ?? "" }))
          .filter((it) => it.text)
      : [],
    board: AREA_IDS.filter((id) => focus.includes(id)).map((area) => ({
      area,
      words: draft.vision[area]?.words ?? [],
      images: draft.vision[area]?.images ?? [],
    })),
  };
}

export async function fetchCard(data: CardData): Promise<Blob> {
  const res = await fetch("/year/card", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("card_failed");
  return res.blob();
}

/**
 * Share the image where the phone can (stories, messages), otherwise save it.
 * Returns how it went, for analytics.
 */
export async function shareOrSave(blob: Blob, filename: string): Promise<"share" | "download" | "cancelled"> {
  const file = new File([blob], filename, { type: "image/png" });
  const nav = navigator as Navigator & { canShare?: (data: ShareData) => boolean };
  if (nav.share && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], title: "My year", text: "arborapps.co/year" });
      return "share";
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return "cancelled";
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return "download";
}
