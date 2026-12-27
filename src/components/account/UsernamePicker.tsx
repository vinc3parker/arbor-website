"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { checkUsernameAction, saveUsernameAction } from "@/app/account/username/actions";
import { FREE, typedName } from "@/lib/username";

const PAUSE_MS = 400;

/**
 * Picking a username: three to tap with the first already chosen, or their own,
 * checked once they pause, and exactly what other people will see.
 */
export function UsernamePicker({
  ideas,
  firstName,
  onSaved,
  aside,
  carryOn,
}: {
  ideas: string[];
  firstName: string;
  onSaved: () => void;
  /** Beside the button, like Cancel. */
  aside?: ReactNode;
  /** Offered when Arbor couldn't save it, so nobody is stuck here. */
  carryOn?: ReactNode;
}) {
  // The page can be drawn again with new ideas; the ones on screen stay.
  const [offered] = useState(ideas);
  const [picked, setPicked] = useState<string | null>(ideas[0] ?? null);
  const [typed, setTyped] = useState("");
  const [line, setLine] = useState<{ says: string; good: boolean } | null>(null);
  const [stuck, setStuck] = useState(false);
  const [saving, setSaving] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const own = typedName(typed);
  const name = own || picked;

  useEffect(() => {
    if (!own) return;
    let live = true;
    const timer = setTimeout(async () => {
      const said = await checkUsernameAction(own).catch(() => null);
      if (live && said) setLine(said.ok ? { says: FREE, good: true } : { says: said.message, good: false });
    }, PAUSE_MS);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [own]);

  async function save() {
    if (saving) return;
    if (!name) {
      setLine({ says: "Type one first.", good: false });
      field.current?.focus();
      return;
    }
    setSaving(true);
    setStuck(false);
    const done = await saveUsernameAction(name).catch(() => ({ ok: false as const, message: "That didn’t save. Try again in a moment.", about: "arbor" as const }));
    if (done.ok) return onSaved();
    setSaving(false);
    setLine({ says: done.message, good: false });
    if (done.about === "name") field.current?.focus();
    else setStuck(true);
  }

  const says = line ?? (picked && !own ? { says: FREE, good: true } : null);
  const wrong = Boolean(line && !line.good);

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
      className="flex flex-col gap-5"
    >
      {offered.length > 0 && (
        <div role="group" aria-label="Free usernames" className="flex flex-wrap gap-2">
          {offered.map((idea) => (
            <button
              key={idea}
              type="button"
              aria-pressed={!own && picked === idea}
              disabled={saving}
              onClick={() => {
                setPicked(idea);
                setTyped("");
                setLine(null);
              }}
              className={`min-h-11 rounded-full border px-4 type-label transition ${
                !own && picked === idea ? "border-fg bg-fg text-bg" : "border-line bg-bg text-fg hover:border-fg-3"
              }`}
            >
              @{idea}
            </button>
          ))}
        </div>
      )}

      <div>
        <label className="flex flex-col gap-2">
          <span className="ui-label">{offered.length > 0 ? "Or your own" : "Username"}</span>
          <span className="relative block">
            <span aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-fg-2">
              @
            </span>
            <input
              ref={field}
              name="username"
              value={typed}
              onChange={(e) => {
                setTyped(e.target.value.replace(/^\s*@+/, ""));
                setLine(null);
                setStuck(false);
              }}
              readOnly={saving}
              maxLength={40}
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              aria-invalid={wrong || undefined}
              aria-describedby="username-says"
              className="ui-field"
              style={{ paddingLeft: "2.125rem" }}
            />
          </span>
        </label>
        <p id="username-says" aria-live="polite" className={`mt-2 min-h-6 text-sm ${wrong ? "text-danger" : "text-fg-2"}`}>
          {says?.says}
        </p>
      </div>

      {name && firstName && (
        <div>
          <p className="ui-label">All they’d see</p>
          <div className="mt-3 flex items-center gap-3">
            <span aria-hidden className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-line bg-bg font-semibold">
              {firstName.trim().slice(0, 1).toUpperCase()}
            </span>
            <p className="min-w-0">
              <span className="block font-medium">{firstName}</span>
              <span className="block break-all text-fg-2">@{name}</span>
            </p>
          </div>
          <p className="mt-3 text-sm text-fg-2">Only people who type all of it can find you.</p>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={saving} className="ui-primary min-w-0 max-w-full break-all">
          {saving ? "Saving…" : name ? `Use @${name}` : "Use this one"}
        </button>
        {aside}
      </div>
      {stuck && carryOn}
    </form>
  );
}
