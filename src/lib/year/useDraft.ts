"use client";

import { useSyncExternalStore } from "react";
import { loadDraft, subscribeDraft, type YearDraft } from "./draft";

/** The draft in this browser: undefined while rendering on the server, null when there's none. */
export function useDraft(): YearDraft | null | undefined {
  return useSyncExternalStore(subscribeDraft, loadDraft, () => undefined);
}
