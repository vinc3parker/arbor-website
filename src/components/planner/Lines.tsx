import { LINES, type LineId } from "@/lib/planner/lines";

/** The lines a band can have on it. Pressing the one that's on takes the band off again. */
export const Lines = ({ line, onPick, label }: { line: LineId | null; onPick: (line: LineId | null) => void; label: string }) => (
  <div className="pl-lines" role="group" aria-label={label}>
    {LINES.map((l) => <button key={l.id} type="button" aria-pressed={l.id === line} onClick={() => onPick(l.id === line ? null : l.id)}>{l.text}</button>)}
  </div>
);
