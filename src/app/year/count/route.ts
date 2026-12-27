import { countPlannerStep } from "@/lib/arbor-core";
import { isStep } from "@/lib/planner/count";
import { fromUs } from "@/lib/planner/find";

/** One more for a step of the planner. Only the step's name goes to Core: nothing about who asked. */
export async function POST(request: Request) {
  if (!fromUs(request)) return new Response(null, { status: 403 });
  const step = (await request.text()).slice(0, 40);
  if (!isStep(step)) return new Response(null, { status: 400 });
  // Trying out a branch isn't someone using the planner.
  if (process.env.VERCEL_ENV === "preview") return new Response(null, { status: 204 });
  try {
    await countPlannerStep(step);
  } catch (e) {
    console.error("Planner count failed", e instanceof Error ? e.message : "");
  }
  return new Response(null, { status: 204 });
}
