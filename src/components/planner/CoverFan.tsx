"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { bookYear } from "@/lib/planner/book";
import { COVERS } from "@/lib/planner/content";
import { homeYear, loginTo } from "@/lib/planner/account";
import { shelf } from "@/lib/planner/store";
import { Cover } from "./Cover";
import { OpenSaved } from "./FirstScreen";
import styles from "./CoverFan.module.css";
import { calm, setFan, spotOf } from "./handoff";

/**
 * This year's three books, held out like a hand of cards, and the way in. They're only on show here: nothing is
 * picked until the next page, where the same three spread out to be chosen from.
 */
export function CoverFan({ year, className = "" }: { year: number; className?: string }) {
  const router = useRouter();
  const fan = useRef<HTMLDivElement>(null);
  const [leaving, setLeaving] = useState(false);
  // Whether this year's book is begun, and whether they'd need to log in to get to it.
  const [mine, setMine] = useState<"none" | "here" | "away">("none");
  const [out, setOut] = useState(false);
  useEffect(() => setFan(null), []);
  useEffect(() => {
    let here = true;
    shelf().then((s) => {
      if (!here) return;
      setOut(!s.look.in && !s.lost);
      setMine(s.books.some((b) => b.year === bookYear()) ? "here" : homeYear() === bookYear() ? "away" : "none");
    }, () => {});
    return () => { here = false; };
  }, []);

  const start = async (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // a new tab opens as usual
    e.preventDefault();
    if (leaving) return;
    setLeaving(true);
    const [books] = await Promise.all([shelf().then((s) => s.books, () => []), new Promise((r) => setTimeout(r, calm() ? 0 : 200))]);
    // Someone who has begun this year's book goes straight back to it, so there's nothing to spread out.
    if (!books.some((b) => b.year === bookYear()) && homeYear() !== bookYear()) setFan([...fan.current!.children].map((el) => spotOf(el as HTMLElement)));
    router.push("/year/write");
  };

  return (
    <>
      <div ref={fan} className={`${styles.fan} ${className}`} aria-hidden="true">
        {COVERS.map((c, i) => (
          <div key={c.id} className={styles.book} style={{ "--i": i - (COVERS.length - 1) / 2 } as CSSProperties}>
            <Cover cover={c.id} year={year} width="fluid" className={styles.cover} />
          </div>
        ))}
      </div>
      <div className="pl-landing-start">
        <Link href="/year/write" onClick={start} data-leaving={leaving || undefined} className="pl-btn pl-btn--main" style={{ padding: "0 32px" }}>{mine === "none" ? "Start" : "Open"} My {year}</Link>
        {out && mine !== "away" && <a href={loginTo("/year/write")} className="pl-link pl-link--light pl-opensaved">Log in to your planner</a>}
        <OpenSaved />
      </div>
    </>
  );
}
