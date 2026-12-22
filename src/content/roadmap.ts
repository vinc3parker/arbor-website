import type { AppId } from "@/lib/brand";

export type DevelopmentStage =
  | "testing"
  | "approaching-testing"
  | "development"
  | "pre-development";

// The month the stages below were last checked. Our progress shows it, so change it only
// after checking every app, never on its own.
export const ROADMAP_CHECKED = "December 2026";

// Public milestones. Download availability is separate:
// reaching testing does not imply an open beta or a published release date.
export const APP_ROADMAP: Record<AppId, {
  stage: DevelopmentStage;
  label: string;
  note: string;
}> = {
  aevo: { stage: "testing", label: "In testing", note: "Aevo is in testing, with the training experience being refined ahead of a wider release." },
  salus: { stage: "testing", label: "In testing", note: "Salus is in testing, with reflection and the guide experience being refined ahead of a wider release." },
  thrive: { stage: "testing", label: "In testing", note: "Thrive is in testing. Early access will be announced when it is available." },
  nura: { stage: "approaching-testing", label: "Approaching testing", note: "Nura is in development and approaching the testing phase. Access is not open yet." },
  wend: { stage: "approaching-testing", label: "Approaching testing", note: "Wend is in development and approaching the testing phase. Access is not open yet." },
  sage: { stage: "development", label: "In development", note: "Sage is in development. Access is not open yet." },
  telos: { stage: "development", label: "In development", note: "Telos is in development. Access is not open yet." },
  kith: { stage: "development", label: "In development", note: "Kith is in development. Access is not open yet." },
};
