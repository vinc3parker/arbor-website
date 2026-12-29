"use client";

import { useEffect, useState } from "react";
import { leaveOut } from "@/lib/visit-count";

type State = "saving" | "out" | "in" | "failed";

const WORDS: Record<State, { title: string; copy: string; button: string }> = {
  saving: {
    title: "Leaving out your visits",
    copy: "This takes a second.",
    button: "Saving",
  },
  out: {
    title: "Your visits aren’t counted in this browser",
    copy: "This lasts about a year, unless you clear your cookies. Open this page in every other browser you use, and on your phone.",
    button: "Count my visits again",
  },
  in: {
    title: "This browser is back in the count",
    copy: "Opening this page again will leave it out.",
    button: "Leave out my visits",
  },
  failed: {
    title: "That didn’t save",
    copy: "Check you’re online and that this browser allows cookies, then try again.",
    button: "Try again",
  },
};

/** Opening the page is the switch: it leaves this browser out straight away. */
export function NotMe() {
  const [state, setState] = useState<State>("saving");

  async function save(out: boolean) {
    setState("saving");
    setState((await leaveOut(out)) ? (out ? "out" : "in") : "failed");
  }

  useEffect(() => {
    let here = true;
    void leaveOut(true).then((saved) => {
      if (here) setState(saved ? "out" : "failed");
    });
    return () => {
      here = false;
    };
  }, []);

  const { title, copy, button } = WORDS[state];
  return (
    <>
      <div role="status">
        <h1 className="ui-title">{title}</h1>
        <p className="mt-4 ui-copy">{copy}</p>
      </div>
      <button type="button" className="ui-secondary mt-8" disabled={state === "saving"} onClick={() => void save(state !== "out")}>
        {button}
      </button>
    </>
  );
}
