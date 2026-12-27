"use client";

import { useState } from "react";
import { set } from "@/lib/planner/book";
import { CONSTELLATIONS, KINDS, chosenConstellation, nearestThree, type Constellation } from "@/lib/planner/constellations";
import { track } from "@/lib/planner/analytics";
import { ConstellationArt } from "./ConstellationArt";
import { sharePicture } from "./SharePicture";
import { download, shareFile, useBook } from "./ui";

// Choosing and sharing the constellation Part II ends with. The book draws it (book/Sky.tsx).

/** One figure to choose: its shape, its name, and what someone who was this did. */
function Shape({ c, on, pick }: { c: Constellation; on: boolean; pick: () => void }) {
  return (
    <button type="button" role="radio" aria-checked={on} className="pl-figure" onClick={pick}>
      <ConstellationArt c={c} size={72} twinkle={false} sky={false} />
      <span><b>The {c.name}</b>You {c.line}.</span>
    </button>
  );
}

/** Which one were they? The three nearest first, then all of them. The sky is opposite, so their stars move as they choose. */
export function ConstellationMark() {
  const { book, update } = useBook();
  const c = chosenConstellation(book);
  // Set as the slip opens, so nothing moves under their finger as they try them.
  const [first] = useState(() => [...new Set([...(c ? [c] : []), ...nearestThree(book)])]);
  const [all, setAll] = useState(false);
  const row = (x: Constellation) => <Shape key={x.id} c={x} on={x.id === c?.id} pick={() => update((b) => set(b, "mark.c2", x.id))} />;
  const share = async () => {
    const file = await sharePicture(book, "stars", "post");
    if (navigator.canShare?.({ files: [file] })) await shareFile(file);
    else download(file, file.name);
    track({ name: "planner_output", params: { output: "share" } });
  };
  return (
    <div role="radiogroup" aria-label="Which of these were you this year?" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div className="serif" style={{ fontSize: 24, lineHeight: 1.2, marginBottom: 4, textWrap: "balance" }}>Which of these were you this year?</div>
      {all ? KINDS.map((k) => <div key={k} style={{ display: "flex", flexDirection: "column", gap: 10 }}><span className="serif" style={{ fontSize: 17, marginTop: 8 }}>{k}</span>{CONSTELLATIONS.filter((x) => x.kind === k).map(row)}</div>) : first.map(row)}
      <div style={{ display: "flex", justifyContent: "space-between", gap: 16 }}>
        <button type="button" className="pl-link pl-link--light" onClick={() => setAll(!all)}>{all ? "Just the nearest" : `See all ${CONSTELLATIONS.length}`}</button>
        {c && <button type="button" className="pl-link pl-link--light" onClick={share}>Share it</button>}
      </div>
    </div>
  );
}
