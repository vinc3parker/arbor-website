"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";

/** Can only be pressed once, and says it's working. */
export function SubmitButton({ children, busy, className }: { children: ReactNode; busy: string; className: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={className}>
      {pending ? busy : children}
    </button>
  );
}
