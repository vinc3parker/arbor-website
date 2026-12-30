"use client";

import { useEffect } from "react";
import { bookYear } from "@/lib/planner/book";
import { deleteBook, hereBooks } from "@/lib/planner/store";

/**
 * For testing on this computer only: throws away this year's book from this browser, never one in an account, and goes back to the first page. Production builds
 * leave it out, so nobody can lose a real book to it.
 *
 * It leaves for the first page before it deletes anything, because the planner saves the open book as you leave it.
 */
export const TestReset = process.env.NODE_ENV === "development" ? Reset : () => null;

function Reset() {
  useEffect(() => {
    if (window.location.pathname !== "/year" || !new URLSearchParams(window.location.search).has("reset")) return;
    (async () => {
      const year = bookYear(new Date());
      for (const b of await hereBooks()) if (b.year === year) await deleteBook(b);
      window.history.replaceState(window.history.state, "", "/year");
    })();
  }, []);
  return <button type="button" className="pl-btn pl-btn--ghost pl-btn--small pl-reset" onClick={() => window.location.replace("/year?reset")}>Reset</button>;
}
