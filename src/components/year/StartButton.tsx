"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useDraft } from "@/lib/year/useDraft";
import { track } from "@/lib/year/analytics";

/** "Start my year", or "Carry on" when there's a draft in this browser. */
export function StartButton({ cta }: { cta: string }) {
  const hasDraft = !!useDraft();
  useEffect(() => {
    track({ name: "year_step", params: { step: "landing", step_number: 0 } });
  }, []);
  if (!hasDraft) {
    return (
      <Link href="/year/start" className="ui-primary year-primary min-w-56" aria-label={`Start my year: ${cta}`}>
        Start my year
      </Link>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Link href="/year/start" className="ui-primary year-primary min-w-56">Carry on with my year</Link>
      <Link href="/year/start?new=1" className="ui-secondary">Start again</Link>
    </div>
  );
}
