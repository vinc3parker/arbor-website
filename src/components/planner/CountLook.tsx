"use client";

import { useEffect } from "react";
import { count } from "@/lib/planner/count";

let counted = false;

/** The first page was opened. Once for each time the site is loaded, however often they come back to it. */
export function CountLook() {
  useEffect(() => {
    if (counted) return;
    counted = true;
    count("looked");
  }, []);
  return null;
}
