"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { APP_BRANDS, type AppId } from "@/lib/brand";
import styles from "./Remembers.module.css";

// An example of "What Arbor knows" in someone's account. It behaves as the real page does:
// each thing can be removed on its own, and a locked one only reaches the app that heard it.
const EXAMPLE: { app: AppId; text: string; locked?: boolean }[] = [
  { app: "aevo", text: "Training for a half marathon in May" },
  { app: "nura", text: "Saving for a weekend in Brighton" },
  { app: "wend", text: "Would rather take the train than drive" },
  { app: "salus", text: "Worried about Mum’s health", locked: true },
];

export function Remembers() {
  const [removed, setRemoved] = useState<AppId[]>([]);
  const list = useRef<HTMLUListElement>(null);

  return (
    <div>
      <ul ref={list} tabIndex={-1} className={styles.list} aria-label="An example of what Arbor remembers">
        {EXAMPLE.map(({ app, text, locked }) => {
          const { name } = APP_BRANDS[app];
          const gone = removed.includes(app);
          return (
            <li key={app} className={styles.row} data-removed={gone || undefined}>
              <Image src={`/images/guides/drawn/${app}-bust.webp`} alt="" width={256} height={256} className={styles.guide} />
              {/* Takes the focus when its button goes, so a keyboard or screen reader stays in place. */}
              <div className={styles.words} tabIndex={-1}>
                <p className={styles.text}>{gone ? <del>{text}</del> : text}</p>
                <p className={styles.who}>
                  {locked && !gone && <Icon name="lock" size={16} className={styles.lock} />}
                  {gone
                    ? "Removed. None of your guides use this now."
                    : locked
                      ? `Only ${name}’s guide uses this`
                      : `From ${name}, for all your guides`}
                </p>
              </div>
              {!gone && (
                <button
                  type="button"
                  className={`ui-secondary ${styles.remove}`}
                  aria-label={`Remove: ${text}`}
                  onClick={(event) => {
                    event.currentTarget.closest("li")?.querySelector<HTMLElement>("[tabindex]")?.focus({ preventScroll: true });
                    setRemoved((now) => [...now, app]);
                  }}
                >
                  Remove
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <p className={styles.note}>
        This is an example.{" "}
        {removed.length > 0 && (
          <button
            type="button"
            className={styles.reset}
            onClick={() => {
              list.current?.focus({ preventScroll: true });
              setRemoved([]);
            }}
          >
            Start it again
          </button>
        )}
      </p>
    </div>
  );
}
