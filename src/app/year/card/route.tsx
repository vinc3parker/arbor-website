import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { GuideBust } from "@/components/year/GuideBust";
import { MotifArt } from "@/components/year/Motif";
import { YearTree } from "@/components/year/YearTree";
import { AREA_BY_ID, motifById } from "@/lib/year/areas";
import { CARD_SIZES, cleanCardData, type CardData } from "@/lib/year/card";
import { cornerLine, headline } from "@/lib/year/result";

// Share cards for Arbor Year (docs/arbor-year.md §3.6, §6): portrait for
// stories, square for the feed, and the vision board. Drawn on the server
// from a POST body, so nothing the person chose to show is ever in a URL.

const PAPER = "#F6F5F2";
const INK = "#0A0A0A";
const FG2 = "#4D4D47";

let assets: Promise<{ medium: Buffer; semibold: Buffer; mark: string }> | null = null;

function loadAssets() {
  assets ??= Promise.all([
    readFile(join(process.cwd(), "assets/fonts/Poppins_500Medium.ttf")),
    readFile(join(process.cwd(), "assets/fonts/Poppins_600SemiBold.ttf")),
    readFile(join(process.cwd(), "public/brand/arbor_mark_ink.png")),
  ]).then(([medium, semibold, mark]) => ({
    medium,
    semibold,
    mark: `data:image/png;base64,${mark.toString("base64")}`,
  }));
  return assets;
}

function Footer({ mark }: { mark: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={mark} width={44} height={44} alt="" />
      <div style={{ display: "flex", fontSize: 34, color: FG2 }}>arborapps.co/year</div>
    </div>
  );
}

function Intentions({ data, size }: { data: CardData; size: number }) {
  if (!data.intentions.length) return null;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18, width: "100%" }}>
      {data.intentions.map((it) => (
        <div key={it.area} style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div style={{ display: "flex", width: 22, height: 22, borderRadius: 11, background: AREA_BY_ID[it.area].colour, flexShrink: 0 }} />
          <div style={{ display: "flex", fontSize: size, color: INK, lineHeight: 1.3 }}>{it.text}</div>
        </div>
      ))}
    </div>
  );
}

function ResultCard({ data, mark }: { data: CardData; mark: string }) {
  const lead = AREA_BY_ID[data.lead];
  const portrait = data.format === "portrait";
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        background: PAPER,
        fontFamily: "Poppins",
        // Portrait keeps the top 190px and bottom 300px clear for the app's own controls.
        padding: portrait ? "210px 90px 320px" : "80px 90px",
        justifyContent: "space-between",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: portrait ? 40 : 28 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
          <div style={{ display: "flex", borderRadius: 999, border: `6px solid ${lead.colour}` }}>
            <GuideBust area={data.lead} size={portrait ? 200 : 150} face="happy" />
          </div>
          <div style={{ display: "flex", fontSize: 30, color: FG2, letterSpacing: 2 }}>ARBOR YEAR</div>
        </div>
        <div style={{ display: "flex", fontSize: portrait ? 92 : 78, fontWeight: 600, lineHeight: 1.05, letterSpacing: -2, color: INK }}>
          {headline(data.subject, data.lead)}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <GuideBust area={data.corner} size={portrait ? 96 : 80} />
          <div style={{ display: "flex", fontSize: portrait ? 46 : 40, color: FG2 }}>{cornerLine(data.corner)}</div>
        </div>
      </div>
      <div style={{ display: "flex", justifyContent: "center" }}>
        {/* No labels: the card renderer can't draw SVG text, and the leaf colours carry it. */}
        <YearTree scores={data.scores} seeds={data.seeds} size={portrait ? 560 : 380} />
      </div>
      {portrait ? <Intentions data={data} size={38} /> : null}
      <Footer mark={mark} />
    </div>
  );
}

function BoardCard({ data, mark }: { data: CardData; mark: string }) {
  const tiles = data.board.flatMap((b) => b.images.map((id) => ({ id, found: motifById(id) })));
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: PAPER, fontFamily: "Poppins", padding: 70, gap: 36 }}>
      <div style={{ display: "flex", fontSize: 64, fontWeight: 600, letterSpacing: -1.5, color: INK }}>{`${data.subject}, going well`}</div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 18 }}>
        {tiles.slice(0, 12).map(({ id, found }) =>
          found ? (
            <div key={id} style={{ display: "flex", flexDirection: "column", width: 300, borderRadius: 24, overflow: "hidden", background: "#EDECE6" }}>
              <svg viewBox="0 0 100 100" width={300} height={220} preserveAspectRatio="xMidYMid slice">
                {/* Called, not rendered: the card renderer only reads plain elements inside an SVG. */}
                {MotifArt({ shape: found.motif.shape, colour: found.area.colour, ink: found.area.ink })}
              </svg>
              <div style={{ display: "flex", padding: "12px 18px", fontSize: 26, color: INK }}>{found.motif.caption}</div>
            </div>
          ) : null,
        )}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 14 }}>
        {data.board.flatMap((b) =>
          b.words.map((w) => (
            <div
              key={`${b.area}-${w}`}
              style={{ display: "flex", padding: "12px 26px", borderRadius: 999, background: AREA_BY_ID[b.area].colour, color: AREA_BY_ID[b.area].onColour, fontSize: 32 }}
            >
              {w}
            </div>
          )),
        )}
      </div>
      <div style={{ display: "flex", flexGrow: 1 }} />
      <Footer mark={mark} />
    </div>
  );
}

export async function POST(request: Request) {
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > 16_000) return new Response("Too large", { status: 413 });
  const data = cleanCardData(await request.json().catch(() => null));
  if (!data) return new Response("Bad card", { status: 400 });

  const { medium, semibold, mark } = await loadAssets();
  const size = CARD_SIZES[data.format];
  return new ImageResponse(
    data.format === "board" ? <BoardCard data={data} mark={mark} /> : <ResultCard data={data} mark={mark} />,
    {
      ...size,
      fonts: [
        { name: "Poppins", data: medium, weight: 500, style: "normal" },
        { name: "Poppins", data: semibold, weight: 600, style: "normal" },
      ],
      headers: { "Cache-Control": "no-store" },
    },
  );
}
