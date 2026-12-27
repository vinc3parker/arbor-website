import { apps } from "@/content/apps";
import { roadmapNote } from "@/content/roadmap";
import type { AppId } from "@/lib/brand";

/** Keep search, social previews and structured data aligned with public stages. */
export function getAppDescription(id: AppId): string {
  return `${apps[id].hero} ${roadmapNote(id, apps[id].name)}`;
}
