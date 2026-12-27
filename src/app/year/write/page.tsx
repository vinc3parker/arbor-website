import { PlannerApp } from "@/components/planner/PlannerApp";
import { apps } from "@/content/apps";

export const metadata = {
  title: "Write your book | Arbor Planner",
  robots: { index: false },
};

/** The apps that are out, and where. Only these links go to the browser, not everything the site says about them. */
const getting = Object.fromEntries(Object.entries(apps).flatMap(([id, a]) => (a.download ? [[id, a.download.url]] : [])));

export default function WritePage() {
  return <PlannerApp getting={getting} />;
}
