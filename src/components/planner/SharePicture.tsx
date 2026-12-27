import type { Book } from "@/lib/planner/book";
import { current } from "@/lib/planner/book";
import { four, pieces } from "@/lib/planner/board";
import { chosenConstellation, inMyVoice } from "@/lib/planner/constellations";
import { capital, goals } from "@/lib/planner/derive";
import { nameWidth, skyFor } from "@/lib/planner/sky";
import { BoardCanvas } from "./book/Board";
import { NightSky } from "./book/Sky";
import { Cover } from "./Cover";
import { pressPicture } from "./press";

// The pictures a finished book can be shared as (docs/arbor-year.md §9). They're laid out at 360 wide and drawn three times
// that size: a story is 1080 × 1920 and a post 1080 × 1350. All but the book itself have their own words in them, so
// nothing is sent until they've picked one and seen it.

export type PictureId = "book" | "stars" | "board" | "three";
export type Shape = "story" | "post";
export const PICTURE_NAMES: Record<PictureId, string> = { book: "The book", stars: "My stars", board: "My board", three: "My three" };

export const hasBoard = (b: Book): boolean => four(b).some(Boolean) || pieces(b).length > 0;

/** The ones there's something to draw for. */
export const picturesOf = (b: Book): PictureId[] =>
  (["book", "stars", "board", "three"] as const).filter((id) => (id === "stars" ? !!chosenConstellation(b) : id === "board" ? hasBoard(b) : id === "three" ? goals(b).length > 0 : true));

/** One page of the board, cut close to its cards. Both pages line up, one over the other. */
function HalfBoard({ b, page, photos, width, under }: { b: Book; page: 0 | 1; photos: Record<string, string>; width: number; /** It follows the first page down, with the same gap as between two cards. */ under?: boolean }) {
  const z = width / 499;
  return (
    <div style={{ position: "relative", flex: "none", width, height: 610 * z, overflow: "hidden", marginTop: under ? -14 * z : 0 }}>
      <div style={{ position: "absolute", left: page ? -26 : -34, top: -64, width: 559, height: 794, zoom: z }}><BoardCanvas b={b} page={page} photos={photos} /></div>
    </div>
  );
}

let pen: CanvasRenderingContext2D | null | undefined;
/** How wide words are in the book's own hand. */
function wordsWidth(words: string, size: number): number {
  if (typeof document === "undefined") return 0;
  pen ??= document.createElement("canvas").getContext("2d");
  if (!pen) return 0;
  const face = getComputedStyle(document.querySelector(".pl") ?? document.body).getPropertyValue("--font-newsreader");
  pen.font = `${size}px ${face || "serif"}`;
  return pen.measureText(words).width;
}

function Inside({ id, shape, b, photos }: { id: PictureId; shape: Shape; b: Book; photos: Record<string, string> }) {
  const story = shape === "story";
  if (id === "book") return <><Cover cover={b.cover} year={b.year} name={b.name} line={b.line} width={story ? 248 : 188} /><h2>I’ve written my {b.year}.</h2></>;
  if (id === "stars") {
    const c = chosenConstellation(b)!;
    // Figures are different sizes and sit in different places, so the sky is moved until this one, names and all, fills the room over the words.
    const { stars, others } = skyFor(b, 19);
    const ys = [...stars.flatMap((s) => [s.y - 24, s.y + 24, s.ty - 8, s.ty + 14]), ...others.map(([, y]) => y)];
    const [high, low] = [Math.min(...ys), Math.max(...ys)];
    const xs = [...stars.flatMap((s) => [s.x - 20, s.x + 20, s.tx - nameWidth(s.name, 19) / 2, s.tx + nameWidth(s.name, 19) / 2]), ...others.map(([x]) => x)];
    const [left, right] = [Math.min(...xs), Math.max(...xs)];
    const [from, to] = story ? [34, 388] : [14, 262];
    const z = Math.min(story ? 0.82 : 0.68, (to - from) / (low - high), 328 / (right - left));
    const top = (from + to) / 2 / z - (high + low) / 2;
    return (
      <>
        <div style={{ position: "absolute", zoom: z, left: Math.min(0, Math.max(360 / z - 559, 180 / z - (left + right) / 2)), top, width: 559 }}><NightSky b={b} n={16} bare /></div>
        <div className="pl-picsaid"><small>In {b.year - 1} I was</small><h2 data-long={c.name.length > 9 || undefined}>The {c.name}</h2><p>I {inMyVoice(c.line)}.</p></div>
      </>
    );
  }
  if (id === "board") {
    const line = current(b, "c4.sentence").trim();
    return (
      <>
        <h2>The life I want</h2>
        <div style={{ display: "flex", flexDirection: story ? "column" : "row" }}>
          <HalfBoard b={b} page={0} photos={photos} width={story ? 204 : 172} />
          <HalfBoard b={b} page={1} photos={photos} width={story ? 204 : 172} under={story} />
        </div>
        {!story && line && line.length <= 90 && <p>In five years, I want to be {line}</p>}
      </>
    );
  }
  const three = goals(b).map((g) => capital(g.title));
  const most = Math.max(...three.map((t) => t.length));
  const size = most > 60 ? 21 : most > 34 ? 24 : story ? 30 : 27;
  // Safari doesn't even out the lines of highlighted words, so one that needs more than a line is given just the room for even ones.
  const room = (t: string) => {
    const fill = (width: number) => t.split(/\s+/).reduce<string[]>((rows, w) => { const row = `${rows.at(-1)} ${w}`; return rows.length && wordsWidth(row, size) <= width ? [...rows.slice(0, -1), row] : [...rows, w]; }, []).length;
    const lines = fill(280);
    if (lines < 2) return undefined;
    let width = 280;
    while (width > 80 && fill(width - 4) === lines) width -= 4;
    return width + 22;
  };
  return (
    <>
      <p>In {b.year}, {three.length > 1 ? "these happen" : "this happens"}</p>
      <ol style={{ fontSize: size }}>{three.map((t) => <li key={t} style={{ maxWidth: room(t) }}><span className="pl-lit">{t}</span></li>)}</ol>
      {b.sealedAt && <div className="pl-picseal"><small>Sealed</small>{b.year}</div>}
    </>
  );
}

export const SharePicture = ({ id, shape, b, photos }: { id: PictureId; shape: Shape; b: Book; photos: Record<string, string> }) => (
  <div className="pl-pic" data-id={id} data-shape={shape}>
    <Inside id={id} shape={shape} b={b} photos={photos} />
    <span className="pl-picby">Arbor Planner&ensp;·&ensp;arborapps.co/year</span>
  </div>
);

/** Their board for the front of a phone: under the clock, and clear of the two buttons at the bottom. */
const LockScreen = ({ b, photos }: { b: Book; photos: Record<string, string> }) => (
  <div className="pl-lock"><HalfBoard b={b} page={0} photos={photos} width={212} /><HalfBoard b={b} page={1} photos={photos} width={212} under /></div>
);

const jpeg = (blob: Blob, name: string) => new File([blob], `${name}.jpg`, { type: "image/jpeg" });

export const sharePicture = async (b: Book, id: PictureId, shape: Shape) =>
  jpeg(await pressPicture(b, (photos) => <SharePicture id={id} shape={shape} b={b} photos={photos} />), `${b.title}, ${PICTURE_NAMES[id].toLowerCase()}`);
export const lockScreen = async (b: Book) => jpeg(await pressPicture(b, (photos) => <LockScreen b={b} photos={photos} />), `${b.title}, my board`);
