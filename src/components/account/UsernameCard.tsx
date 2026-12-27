"use client";

import { useState, useTransition } from "react";
import { saveBirthdayAction, setFindableAction, type Saved } from "@/app/account/username/actions";
import { foundLine, waitLine, type MyUsername } from "@/lib/username";
import { UsernamePicker } from "./UsernamePicker";

/** Your username on the account page: change it, and whether people can find you by it. */
export function UsernameCard({ mine, ideas, firstName, birthday }: { mine: MyUsername | null; ideas: string[]; firstName: string; birthday: string }) {
  const [changing, setChanging] = useState(false);
  const [born, setBorn] = useState(birthday);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  if (!mine) {
    return (
      <div className="ui-surface p-6 sm:p-8">
        <p className="text-fg-2">We couldn’t load your username just now. Try again in a moment.</p>
      </div>
    );
  }

  if (!mine.username || changing) {
    return (
      <div className="ui-surface p-6 sm:p-8">
        <UsernamePicker
          key={mine.username ?? "new"}
          ideas={mine.username ? [] : ideas}
          firstName={firstName}
          onSaved={() => setChanging(false)}
          aside={
            changing && (
              <button type="button" onClick={() => setChanging(false)} className="ui-secondary">
                Cancel
              </button>
            )
          }
        />
      </div>
    );
  }

  const wait = waitLine(mine.canChangeFrom);
  const save = (change: () => Promise<Saved>) =>
    start(async () => {
      setError(null);
      const done = await change().catch(() => null);
      if (!done?.ok) setError(done?.message ?? "That didn’t save. Try again in a moment.");
    });

  return (
    <div className="ui-surface p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[1.375rem] font-semibold break-all">@{mine.username}</p>
          {wait && <p className="mt-1 text-sm text-fg-2">{wait}</p>}
        </div>
        {!wait && (
          <button type="button" onClick={() => setChanging(true)} className="ui-secondary">
            Change it
          </button>
        )}
      </div>

      <div className="mt-6 border-t border-line pt-6">
        <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4">
          <span className="font-medium">Let people find me</span>
          <input
            type="checkbox"
            checked={mine.findable}
            disabled={pending}
            aria-describedby="findable-says"
            onChange={(e) => {
              const on = e.target.checked;
              save(() => setFindableAction(on));
            }}
            className="h-5 w-5 shrink-0 accent-fg"
          />
        </label>
        <p id="findable-says" aria-live="polite" className="mt-1 text-sm text-fg-2">
          {foundLine(mine)}
        </p>
        {mine.found === "age_unknown" && (
          <form
            className="mt-4 flex flex-wrap items-end gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              save(() => saveBirthdayAction(born));
            }}
          >
            <label className="flex flex-col gap-2">
              <span className="ui-label">When were you born?</span>
              <input type="date" required value={born} max={new Date().toISOString().slice(0, 10)} autoComplete="bday" onChange={(e) => setBorn(e.target.value)} className="ui-field" />
            </label>
            <button type="submit" disabled={pending} className="ui-secondary">
              Add my birthday
            </button>
          </form>
        )}
        {error && (
          <p role="alert" className="mt-3 text-sm text-danger">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
