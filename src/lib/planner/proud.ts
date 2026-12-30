import { current, type Book } from "./book.ts";
import { goals, stopPath } from "./derive.ts";

// What they were proud of (page 7) comes back beside one of their three, so they remember what they can do. It's only
// worth saying if it's about the same thing: nursing their mum has nothing to do with having friends round for dinner.

/** Different words for one thing, where the words alone don't show it. */
const SAME: RegExp[] = [
  /\b(running|jog\w*|marathons?|half marathon|parkruns?|triathlons?|races?|(ran|run|first|an?|my) \d+ ?k|ran (a|my|the|every|\d)[\w ]*(k|mile|miles|half|race|marathon|week|day)|run (a|my|the|every|\d)[\w ]*(k|mile|miles|half|race|marathon|week|day))\b/i,
  /\b(jobs?|clients?|customers?|promot\w+|pay rise|a raise|salary|boss|business|career|freelanc\w*|self-employed|work for myself|my own (company|shop|studio)|interviews?)\b/i,
  /\b(sav(e|ed|ing|ings)|debts?|mortgage|paid off|pay off|deposit|budget\w*|overdraft)\b/i,
  /\b(cook\w*|bak(e|ed|ing)|recipes?)\b/i,
  /\b(writ(e|ing|ten)|wrote|novels?|poems?|blog)\b/i,
  /\b(mum|mam|mom|mother)\b/i,
  /\b(dad|father)\b/i,
  /\b(sleep\w*|slept|bed on time|early nights?)\b/i,
];
/** Words that are in anything, so sharing one means nothing. */
const PLAIN = new Set("about after again always another anything because been before being best better came come could days does doing done down each even ever every everything feel felt finally find first from gave getting give goes going good have having help into just keep kept know last life like little long look looked made make making many month more most much myself never next once only other over people properly really same some someone something started still stopped such take than that their them then there these they thing things this three through time times took turn under until very want week weeks well went were what when where which while whole with without year years your".split(" "));
const stem = (w: string) => w.replace(/(ing|ed|es|s|e)$/, "");
const words = (t: string) => new Set((t.toLowerCase().match(/\p{L}{4,}/gu) ?? []).filter((w) => !PLAIN.has(w)).map(stem));

/** Whether two things they've written are about the same thing. It would rather miss one than say one that isn't. */
export function alike(a: string, b: string): boolean {
  const all = words(b);
  return [...words(a)].some((w) => all.has(w)) || SAME.some((x) => x.test(a) && x.test(b));
}

/** What they were proud of that goes with one of their three, if anything does. None is said twice. */
export function proudFor(b: Book, i: number): string {
  const did = [0, 1, 2].map((n) => current(b, `c1.proud.${n}.did`).trim()).filter(Boolean);
  let mine = "";
  goals(b).slice(0, i + 1).forEach((g, j) => {
    const at = did.findIndex((d) => alike(d, `${g.title} ${current(b, stopPath(j, "dec"))}`));
    mine = at < 0 ? "" : did.splice(at, 1)[0];
  });
  return goals(b)[i] ? mine : "";
}
