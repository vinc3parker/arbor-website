"use client";

import { useState } from "react";
import { current, isDry, list, rows as rowsNow, set, str, type Book } from "@/lib/planner/book";
import type { Block, OptionSource, QuoteSource, Step, TabSource } from "@/lib/planner/content";
import { goals, leaving, strengths, twoYears, twoYearsNow, values } from "@/lib/planner/derive";
import { YearRing } from "../YearRing";
import { Chips, DryLine, Field, Ink, Paper, Tabs, useBook } from "../ui";

// The shared blocks most steps are made of. A block's key is a full answer
// path, or (inside tabs) a key under `${base}.${tab}`.

type TabDef = { id: string; label: string; q?: string; q2?: string; ph?: string; ph2?: string };

function fill(text: string | undefined, tab?: TabDef): string | undefined {
  if (!text || !tab) return text;
  if (text === "@q") return tab.q;
  if (text === "@q2") return tab.q2;
  if (text === "@ph") return tab.ph;
  if (text === "@ph2") return tab.ph2;
  return text;
}

function options(b: Book, src: string[] | OptionSource): string[] {
  if (Array.isArray(src)) return src;
  if (src === "twoYears") return twoYears(b);
  if (src === "comeTo") return strengths(b);
  return values(b);
}

function quote(b: Book, from: QuoteSource, tab?: TabDef): string {
  switch (from) {
    case "proud": return rowsNow<{ did: string }>(b, "c1.proud").map((p) => p?.did).filter(Boolean).join("; ");
    case "sentence": return current(b, "c3.sentence");
    case "thisYear": return tab ? [current(b, `c1.living.${tab.id}.a1`), str(b, `c1.living.${tab.id}.felt`) && `Felt ${str(b, `c1.living.${tab.id}.felt`).toLowerCase()}.`].filter(Boolean).join(" ") : "";
    case "letterNearly": return current(b, "c3.letter.nearly");
    case "leaving": return leaving(b).map((l) => l.t).join("; ");
    case "three": return goals(b).map((g, i) => `${i + 1}. ${g.title}`).join("   ");
  }
}

function Rows({ block }: { block: Extract<Block, { t: "rows" }> }) {
  const { book, update } = useBook();
  const rows = list<Record<string, string>>(book, block.key);
  const dry = isDry(book, block.key);
  const setCell = (i: number, k: string, v: string) =>
    update((b) => {
      const next = Array.from({ length: block.n }, (_, j) => ({ ...(list<Record<string, string>>(b, block.key)[j] ?? {}) }));
      next[i][k] = v;
      while (next.length && Object.values(next[next.length - 1]).every((x) => !x)) next.pop();
      return set(b, block.key, next);
    });
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {block.label && <span className="pl-lbl">{block.label}</span>}
      {Array.from({ length: block.n }, (_, i) => (
        <div key={i} className={i ? "pl-rowsep" : undefined} style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
          {block.numbered && <span className="serif" style={{ color: "var(--rust)", fontSize: 17, lineHeight: "28px", width: 14 }}>{i + 1}</span>}
          <div style={{ flex: 1, display: "grid", gridTemplateColumns: block.cols.length === 2 && !block.cols.some((c) => c.lines) ? "minmax(0,1fr) minmax(0,2fr)" : "minmax(0,1fr)", gap: 8 }}>
            {block.cols.map((c) => (
              <div key={c.k}>
                {block.cols.length > 1 && (block.numbered || c.lines) && <span className="pl-flabel">{c.label}</span>}
                {dry ? <DryLine path={`${block.key}.${i}.${c.k}`} label={`${c.label} ${i + 1}`} lines={c.lines} /> : (
                  <Ink label={`${c.label} ${i + 1}`} value={rows[i]?.[c.k] ?? ""} lines={c.lines ?? 1} placeholder={c.ph} onChange={(v) => setCell(i, c.k, v)} />
                )}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function BlockView({ block, base, tab }: { block: Block; base?: string; tab?: TabDef }) {
  const { book, update } = useBook();
  const path = (k: string) => (base ? `${base}.${k}` : k);
  switch (block.t) {
    case "field":
      return <Field path={path(block.key)} label={fill(block.label, tab) ?? ""} lines={block.lines} ph={fill(block.ph, tab)} sub={block.sub} />;
    case "rows":
      return <Rows block={block} />;
    case "chips": {
      const p = path(block.key);
      const opts = options(book, block.options);
      const v = block.options === "twoYears" ? twoYearsNow(book, str(book, p)) : book.answers[p];
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <span className="pl-flabel">{block.label}</span>
          {opts.length ? (
            <Chips label={block.label} options={opts} multi={block.multi} max={block.max} value={Array.isArray(v) ? (v as string[]) : typeof v === "string" ? v : ""} onChange={(x) => !isDry(book, p) && update((b) => set(b, p, x))} />
          ) : (
            <span className="pl-sub">Nothing to choose from yet: it comes from an earlier step.</span>
          )}
        </div>
      );
    }
    case "note":
      return <p className="pl-sub" style={{ margin: 0, fontSize: 12.5, lineHeight: 1.5 }}>{block.text}</p>;
    case "quote": {
      const q = quote(book, block.from, tab);
      if (!q) return null;
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <span className="pl-sub">{block.label}</span>
          <span className="pl-quote">{q}</span>
        </div>
      );
    }
    case "ring":
      return <div style={{ display: "flex", justifyContent: "center" }}><YearRing b={book} size={200} ink /></div>;
  }
}

function tabsFor(b: Book, src: TabSource): TabDef[] {
  if (src === "values") return values(b).map((v) => ({ id: v, label: v }));
  if (src === "goals") return goals(b).map((g, i) => ({ id: String(i), label: `${i + 1}. ${g.title.length > 22 ? g.title.slice(0, 21) + "…" : g.title}` }));
  return src.fixed;
}

export function TabsStep({ step }: { step: Step }) {
  const { book } = useBook();
  const t = step.tabs!;
  const tabs = tabsFor(book, t.source);
  const [at, setAt] = useState(0);
  if (!tabs.length)
    return <Paper><p className="pl-sub" style={{ margin: 0 }}>{t.source === "values" ? "Choose your values in the step before this one first." : "Choose your three first: they’re in Chapter IV, step 2."}</p></Paper>;
  const tab = tabs[Math.min(at, tabs.length - 1)];
  const base = `${t.base}.${tab.id}`;
  const done = (i: number) => Object.keys(book.answers).some((k) => k.startsWith(`${t.base}.${tabs[i].id}.`));
  return (
    <Paper>
      <Tabs tabs={tabs} at={Math.min(at, tabs.length - 1)} onPick={setAt} done={done} />
      {t.blocks.map((bl, i) => <BlockView key={`${tab.id}-${i}`} block={bl} base={base} tab={tab} />)}
      {at < tabs.length - 1 && (
        <button type="button" className="pl-link" style={{ alignSelf: "flex-end" }} onClick={() => setAt(at + 1)}>Next: {tabs[at + 1].label} →</button>
      )}
    </Paper>
  );
}

export function BlocksStep({ step }: { step: Step }) {
  const blocks = step.blocks ?? [];
  return <Paper>{blocks.map((bl, i) => <BlockView key={i} block={bl} />)}</Paper>;
}
