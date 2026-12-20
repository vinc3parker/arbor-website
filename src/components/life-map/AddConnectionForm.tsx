"use client";

import { useActionState, useEffect, useRef } from "react";
import type { LifeLinkRelation, LifeMapChoice } from "@/lib/arbor-core";
import { addConnectionAction, type ConnectionState } from "@/app/profile/connections/actions";
import { capitalise, RELATION_WORDS } from "./lifeMapText";
import { domainLabel } from "@/components/account/labels";

const initial: ConnectionState = {};

const GROUPS: Array<{ kind: LifeMapChoice["kind"]; label: string }> = [
  { kind: "domain", label: "Life areas" },
  { kind: "axis", label: "Feelings" },
  { kind: "person", label: "People" },
];

function ChoiceSelect({ id, name, label, choices }: { id: string; name: string; label: string; choices: LifeMapChoice[] }) {
  return (
    <div>
      <label htmlFor={id} className="ui-label">
        {label}
      </label>
      <select id={id} name={name} required defaultValue="" className="ui-field mt-2">
        <option value="" disabled>
          Choose…
        </option>
        {GROUPS.map((group) => {
          const items = choices.filter((c) => c.kind === group.kind);
          if (!items.length) return null;
          return (
            <optgroup key={group.kind} label={group.label}>
              {items.map((c) => (
                <option key={`${c.kind}|${c.ref}`} value={`${c.kind}|${c.ref}`}>
                  {c.kind === "person" ? c.label : c.kind === "domain" ? domainLabel(c.ref) : capitalise(c.label)}
                </option>
              ))}
            </optgroup>
          );
        })}
      </select>
    </div>
  );
}

/** "Add a connection": two things from your life and how one affects the other. */
export function AddConnectionForm({
  choices,
  relations,
}: {
  choices: LifeMapChoice[];
  relations: LifeLinkRelation[];
}) {
  const [state, action, pending] = useActionState(addConnectionAction, initial);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.done) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={action} className="rounded-2xl border border-line bg-bg p-5 sm:p-6">
      <h2 className="type-label text-fg">Add a connection</h2>
      <p className="mt-1 type-caption text-fg-2">
        Something Arbor hasn&apos;t picked up yet. Every guide that can see both sides will know.
      </p>

      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        <ChoiceSelect id="connection-from" name="from" label="This" choices={choices} />
        <div>
          <label htmlFor="connection-relation" className="ui-label">
            How
          </label>
          <select id="connection-relation" name="relation" required defaultValue="" className="ui-field mt-2">
            <option value="" disabled>
              Choose…
            </option>
            {relations.map((r) => (
              <option key={r} value={r}>
                {RELATION_WORDS[r]}
              </option>
            ))}
          </select>
        </div>
        <ChoiceSelect id="connection-to" name="to" label="That" choices={choices} />
      </div>

      <div className="mt-4">
        <label htmlFor="connection-summary" className="ui-label">
          In your words <span className="text-fg-3">(optional)</span>
        </label>
        <input
          id="connection-summary"
          name="summary"
          maxLength={160}
          placeholder="Work stress is why I stopped running"
          className="ui-field mt-2"
        />
      </div>

      {state.error && (
        <p role="alert" className="mt-4 type-caption text-danger">
          {state.error}
        </p>
      )}
      {state.done && (
        <p role="status" className="mt-4 type-caption text-fg-2">
          Added. You&apos;ll find it in the list above.
        </p>
      )}

      <button type="submit" disabled={pending} className="ui-primary mt-5 whitespace-nowrap">
        {pending ? "Adding…" : "Add connection"}
      </button>
    </form>
  );
}
