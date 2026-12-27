"use client";

import { UsernamePicker } from "./UsernamePicker";

/** The step after signing up, then on to where they were going. */
export function UsernameStep({ ideas, firstName, next }: { ideas: string[]; firstName: string; next: string }) {
  // A full load, as Arbor Grove is its own app under /grove.
  const go = () => window.location.assign(next);
  return (
    <div className="mt-8">
      <UsernamePicker
        ideas={ideas}
        firstName={firstName}
        onSaved={go}
        carryOn={
          <button type="button" onClick={go} className="self-start text-fg underline underline-offset-4 transition hover:text-fg-2">
            Carry on, and pick one next time
          </button>
        }
      />
    </div>
  );
}
