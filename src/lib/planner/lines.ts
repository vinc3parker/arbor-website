// The line on the paper band round their book: what kind of year it is. Six are written for the six Arbor personas
// (shared/personas), one each, and two for people we haven't thought of. They're seen by whoever the book is shared with,
// so none gives away anything private, promises anything, or says they're struggling. The id is what a book keeps, so a
// line can be reworded without anyone losing theirs. One that stops being offered stays in this list.

export const LINES = [
  { id: "locked-in", text: "Locked in" }, // Kai
  { id: "how-good", text: "See how good I can get" }, // Jess
  { id: "for-me", text: "This one’s for me" }, // Ellie
  { id: "myself", text: "Back to myself" }, // Dev
  { id: "breathe", text: "Room to breathe" }, // Priya
  { id: "own-time", text: "In my own time" }, // Sam
  { id: "easy", text: "Taking it easy" },
  { id: "yes", text: "Say yes more" },
] as const;

export type LineId = (typeof LINES)[number]["id"];

export const lineText = (id: LineId | null | undefined): string | null => LINES.find((l) => l.id === id)?.text ?? null;
