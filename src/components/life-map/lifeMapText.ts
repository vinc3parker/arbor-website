import type { LifeLinkRelation, LifeMapEnd, LifeMapLink } from "@/lib/arbor-core";
import { appName, domainLabel } from "@/components/account/labels";

// Words for the life map (arbor-core docs/life-graph.md). Plain, and always
// honest about where a connection came from: something you said, something an
// app guessed, or something you kept.

export const RELATION_WORDS: Record<LifeLinkRelation, string> = {
  drives: "drives",
  blocks: "gets in the way of",
  supports: "helps",
  drains: "drains",
  part_of: "is part of",
  involves: "involves",
  competes_with: "competes with",
};

/** "Money stress", not "money stress", at the start of a line. */
export function capitalise(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * An end as the page names it. Life areas use the brand's names ("Money",
 * "Mind"), not Core's label, which carries a "(life area)" note for guides.
 */
export function endLabel(end: LifeMapEnd): string {
  return end.kind === "domain" ? domainLabel(end.ref) : end.label;
}

/** "Rent going up drives money stress", "Money stress gets in the way of Health". */
export function connectionLine(link: Pick<LifeMapLink, "from" | "relation" | "to">): string {
  return `${capitalise(endLabel(link.from))} ${RELATION_WORDS[link.relation]} ${endLabel(link.to)}`;
}

function monthYear(iso: string): string {
  const d = new Date(iso);
  const sameYear = d.getFullYear() === new Date().getFullYear();
  return d.toLocaleDateString("en-GB", sameYear ? { month: "long" } : { month: "long", year: "numeric" });
}

/** "You said this in Nura · 3 times since October", "Aevo’s guess", "You kept this". */
export function provenance(link: LifeMapLink): string {
  const where =
    link.origin === "confirmed"
      ? "You kept this"
      : link.origin === "inferred"
        ? `${appName(link.sourceApp)}’s guess`
        : link.sourceApp === "arbor"
          ? "You added this"
          : `You said this in ${appName(link.sourceApp)}`;
  const seen = link.timesSeen > 1 ? ` · ${link.timesSeen} times since ${monthYear(link.firstSeenAt)}` : "";
  return `${where}${seen}`;
}

/** The life area a connection is listed under: its first end's, else its second's. */
export function areaOf(link: LifeMapLink): string {
  return link.from.areas[0] ?? link.to.areas[0] ?? "other";
}

export function areaTitle(area: string): string {
  return area === "other" ? "Everything else" : domainLabel(area);
}

/** Areas in the brand guide's order, so the page reads the same every time. */
export const AREA_ORDER = [
  "wellbeing",
  "health",
  "finance",
  "organisation",
  "connections",
  "purpose",
  "growth",
  "adventure",
  "other",
];
