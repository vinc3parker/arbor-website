"use client";

import { useActionState } from "react";
import type { LifeMapLink } from "@/lib/arbor-core";
import {
  confirmConnectionAction,
  removeConnectionAction,
  type ConnectionState,
} from "@/app/profile/connections/actions";
import { Icon } from "@/components/Icon";
import { appName } from "@/components/account/labels";
import { connectionLine, provenance } from "./lifeMapText";

const initial: ConnectionState = {};

/**
 * One connection: what it says, where it came from, and the two answers the
 * person can give. "Yes, that's right" keeps it for good; "Not right" removes
 * it straight away and Arbor never guesses it again.
 */
export function ConnectionCard({ link }: { link: LifeMapLink }) {
  const [confirmState, confirm, confirming] = useActionState(confirmConnectionAction, initial);
  const [removeState, remove, removing] = useActionState(removeConnectionAction, initial);
  const line = connectionLine(link);
  const kept = link.origin === "confirmed" || confirmState.done;
  const error = confirmState.error ?? removeState.error;
  const showSummary = link.summary.toLowerCase() !== line.toLowerCase();

  if (removeState.done) {
    return (
      <li role="status" className="rounded-2xl border border-line bg-bg px-5 py-4 type-caption text-fg-2">
        Removed. Arbor won&apos;t suggest this again.
      </li>
    );
  }

  return (
    <li className={`rounded-2xl border border-line bg-bg p-5 transition ${removing || confirming ? "opacity-60" : ""}`}>
      <p className="type-label text-fg">{line}</p>
      {showSummary && <p className="mt-1 text-base text-fg-2">{link.summary}</p>}
      <p className="mt-2 type-caption text-fg-3">{provenance(link)}</p>
      {link.keptIn && (
        <p className="mt-2 flex items-center gap-1.5 type-caption text-fg-2">
          <Icon name="lock" size={14} />
          Only {appName(link.keptIn)}&apos;s guide uses this
        </p>
      )}

      {error && (
        <p role="alert" className="mt-3 type-caption text-danger">
          {error}
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {kept ? (
          <span className="ui-status">Kept</span>
        ) : (
          <form action={confirm}>
            <input type="hidden" name="id" value={link.id} />
            <button type="submit" disabled={confirming || removing} className="ui-secondary whitespace-nowrap">
              {confirming ? "Saving…" : "Yes, that’s right"}
            </button>
          </form>
        )}
        <form action={remove}>
          <input type="hidden" name="id" value={link.id} />
          <button
            type="submit"
            disabled={confirming || removing}
            aria-label={`Not right: ${line}`}
            className="inline-flex min-h-12 items-center whitespace-nowrap rounded-xl px-3 type-label text-fg-2 transition hover:bg-surface hover:text-fg"
          >
            {removing ? "Removing…" : "Not right"}
          </button>
        </form>
      </div>
    </li>
  );
}
