// A PDF with one picture to a page, at A5, and the page's words laid under it unseen, so they can be searched, copied and
// read aloud. That's all the planner needs, so it's written here and not with a library.

/** A word, and where it is on the page: every measure is a share of the page's width. */
export interface PdfWord { t: string; x: number; y: number; w: number; h: number }
export interface PdfPage { width: number; height: number; jpeg: Uint8Array; words?: PdfWord[] }

const [W, H] = [419.53, 595.28];

/** Titles can have any letter in them, so they're written as UTF-16. */
const hex = (s: string) => "<FEFF" + [...Array(s.length).keys()].map((i) => s.charCodeAt(i).toString(16).padStart(4, "0")).join("").toUpperCase() + ">";

const CURLY: Record<string, number> = { "…": 0x85, "‘": 0x91, "’": 0x92, "“": 0x93, "”": 0x94, "•": 0x95, "–": 0x96, "—": 0x97 };
const letters = (t: string) => [...t].map((c) => {
  const n = CURLY[c] ?? c.codePointAt(0)!;
  return n < 32 || n > 255 ? "?" : n > 126 || "()\\".includes(c) ? `\\${n.toString(8).padStart(3, "0")}` : c;
}).join("");
const under = (words: PdfWord[]) => words.map(({ t, x, y, w, h }) => {
  const size = h * W * 0.75;
  return `/F ${size.toFixed(1)} Tf ${((w * W * 100) / (t.length * size * 0.5)).toFixed(0)} Tz 1 0 0 1 ${(x * W).toFixed(1)} ${(H - (y + h * 0.78) * W).toFixed(1)} Tm (${letters(t)} ) Tj`;
}).join("\n");

export function pdf(pages: PdfPage[], title: string): Blob {
  const parts: (Uint8Array | string)[] = [];
  const at: number[] = [];
  let size = 0;
  const put = (p: Uint8Array | string) => { parts.push(p); size += p.length; };
  const obj = (n: number, ...body: (Uint8Array | string)[]) => { at[n] = size; put(`${n} 0 obj\n`); body.forEach(put); put("\nendobj\n"); };
  put("%PDF-1.4\n");
  obj(1, "<< /Type /Catalog /Pages 2 0 R /ViewerPreferences << /DisplayDocTitle true >> >>");
  obj(2, `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${4 + i * 3} 0 R`).join(" ")}] >>`);
  obj(3, `<< /Title ${hex(title)} /Creator (Arbor Planner) >>`);
  pages.forEach((p, i) => {
    const n = 4 + i * 3;
    const show = `${p.words?.length ? `BT 3 Tr\n${under(p.words)}\nET\n` : ""}q ${W} 0 0 ${H} 0 0 cm /P Do Q`;
    obj(n, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /P ${n + 1} 0 R >> /Font << /F << /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >> >> >> /Contents ${n + 2} 0 R >>`);
    obj(n + 1, `<< /Type /XObject /Subtype /Image /Width ${p.width} /Height ${p.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpeg.length} >>\nstream\n`, p.jpeg, "\nendstream");
    obj(n + 2, `<< /Length ${show.length} >>\nstream\n${show}\nendstream`);
  });
  const xref = size;
  put(`xref\n0 ${at.length}\n0000000000 65535 f \n${at.slice(1).map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size ${at.length} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(parts as BlobPart[], { type: "application/pdf" });
}
