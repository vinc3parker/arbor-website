"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent, type Ref } from "react";
import { anyOut, comingOut, plannedFor } from "@/content/roadmap";
import { APP_BRANDS } from "@/lib/brand";
import { address, hearSource } from "@/lib/planner/hear";

/** The next app with a day still to come. Aevo first, then whichever is after it. */
const next = () => comingOut()[0];
export const hearLink = () => `Hear when ${next() && !anyOut() ? "Arbor’s first app" : "the next Arbor app"} opens`;

/** An email address, if they'd like one when an app opens. Only this sheet asks, and only once they've opened it. */
export function Hear({ heading, onBack, onLeft }: { heading: Ref<HTMLHeadingElement>; onBack: () => void; onLeft: () => void }) {
  const [app] = useState(next);
  const [typed, setTyped] = useState("");
  const [state, setState] = useState<"" | "sending" | "wrong" | "failed" | "left">("");
  const field = useRef<HTMLInputElement>(null);
  const answer = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (state === "left") answer.current?.focus({ preventScroll: true }); }, [state]);
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === "Escape") onBack(); }; window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f); }, [onBack]);
  const name = app && APP_BRANDS[app].name;
  const day = app && plannedFor(app, { year: false });

  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (state === "sending") return;
    const email = address(typed);
    if (!email) { setState("wrong"); field.current?.focus(); return; }
    setState("sending");
    try {
      const { supabase } = await import("@/lib/supabase");
      const { error } = await supabase.from("waitlist").insert({ email, source: hearSource(app) });
      // Already on the list is as good as joining it.
      if (error && error.code !== "23505") throw error;
      setTyped(email);
      setState("left");
      onLeft();
    } catch {
      setState("failed");
    }
  };

  const icon = app && (
    // eslint-disable-next-line @next/next/no-img-element
    <img className="pl-hearicon" src={APP_BRANDS[app].icon} alt="" width={56} height={56} />
  );
  if (state === "left") return (
    <section className="pl-keeps pl-hear" aria-labelledby="pl-hear">
      {icon}
      <h1 id="pl-hear" ref={answer} tabIndex={-1} className="serif">We’ll let you know</h1>
      <p>We’ll email <b>{typed}</b> when {name ?? "the next app"} opens.</p>
      <div className="pl-slipfoot"><button type="button" className="pl-btn" onClick={onBack}>Done</button></div>
    </section>
  );
  return (
    <section className="pl-keeps pl-hear" aria-labelledby="pl-hear">
      {icon}
      <h1 id="pl-hear" ref={heading} tabIndex={-1} className="serif">{name ? `${name} opens ${anyOut() ? "next" : "first"}` : "Hear when the next app opens"}</h1>
      <p>{name && day ? `${APP_BRANDS[app].line} It’s planned for the App Store on ${day}.` : "Arbor makes an app for each part of your life. The next one is on its way."}</p>
      <form onSubmit={send} noValidate aria-busy={state === "sending"}>
        <label htmlFor="pl-hearemail">Your email address</label>
        <input ref={field} id="pl-hearemail" name="email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} placeholder="you@example.com" value={typed} readOnly={state === "sending"} aria-invalid={state === "wrong"} aria-describedby="pl-hearsays" onChange={(e) => { setTyped(e.target.value); if (state) setState(""); }} />
        {state === "wrong" && <p className="pl-hearwrong" role="alert">That email doesn’t look quite right. Check it and try again.</p>}
        {state === "failed" && <p className="pl-hearwrong" role="alert">That didn’t go through. Try it once more.</p>}
        <p id="pl-hearsays" className="pl-hearsays">We’ll email you when {name ? `${name} opens, and when each new Arbor app does` : "each new Arbor app opens"}. Nothing else, and you can stop the emails whenever you like. <Link href="/privacy#arbor-year" target="_blank" rel="noopener">Privacy policy</Link></p>
        <div className="pl-slipfoot">
          <button type="button" className="pl-link" onClick={onBack}>No thanks</button>
          <button type="submit" className="pl-btn">{state === "sending" ? "Sending" : "Email me when it opens"}</button>
        </div>
      </form>
    </section>
  );
}
