"use client";

import { useEffect, type RefObject } from "react";
import { FREE, HELPER, typedName, type NameCheck } from "@/lib/username";

const PAUSE_MS = 400;

/** What was last said about a name, and which name it was about. */
export type Said = { name: string; check: NameCheck } | null;

/** The username on the sign-up form, checked once they pause. */
export function UsernameField({
  value,
  onChange,
  said,
  onSaid,
  check,
  field,
}: {
  value: string;
  onChange: (typed: string) => void;
  said: Said;
  onSaid: (said: Said) => void;
  check: (name: string) => Promise<NameCheck | null>;
  field: RefObject<HTMLInputElement | null>;
}) {
  const name = typedName(value);
  useEffect(() => {
    if (!name) return;
    let live = true;
    const timer = setTimeout(async () => {
      const answer = await check(name).catch(() => null);
      if (live && answer) onSaid({ name, check: answer });
    }, PAUSE_MS);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [name, check, onSaid]);

  const now = said?.name === name ? said.check : null;
  const wrong = now?.ok === false;
  return (
    <div>
      <label className="flex flex-col gap-2">
        <span className="ui-label">Username</span>
        <span className="relative block">
          <span aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-fg-2">
            @
          </span>
          <input
            ref={field}
            name="username"
            type="text"
            required
            value={value}
            onChange={(e) => onChange(e.target.value.replace(/^\s*@+/, ""))}
            maxLength={40}
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            aria-invalid={wrong || undefined}
            aria-describedby="signup-username-says"
            className="ui-field"
            style={{ paddingLeft: "2.125rem" }}
          />
        </span>
      </label>
      <p id="signup-username-says" aria-live="polite" className={`mt-2 text-sm ${wrong ? "text-danger" : "text-fg-2"}`}>
        {now ? (now.ok ? FREE : now.message) : HELPER}
      </p>
    </div>
  );
}
