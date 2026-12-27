// The email that tells people an app is open. How to use it: docs/launch-email.md
//   node scripts/launch-email/run.mjs preview | check | add | test | send

import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createInterface } from "node:readline/promises";
import { parseArgs } from "node:util";
import { EMAILS, html, plain } from "./email.mjs";
import { resend, waitlist } from "./resend.mjs";
import { add, check, send, Stop, test } from "./steps.mjs";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { app: { type: "string", default: "aevo" }, link: { type: "string" }, to: { type: "string" }, out: { type: "string" } },
});
const [command] = positionals;
const { app } = values;
const say = (line) => console.log(line);

const need = (...names) => {
  const name = names.find((n) => process.env[n]);
  if (!name) throw new Stop(`Missing ${names.join(" or ")}. See docs/launch-email.md.`);
  return process.env[name];
};

/** Only someone sitting at a terminal can say yes, never a script or an assistant. */
async function confirm(n) {
  if (!process.stdin.isTTY) throw new Stop("The real send has to be typed by a person in a terminal.");
  const words = `send to ${n}`;
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const typed = await rl.question(`\nThis emails ${n} real ${n === 1 ? "person" : "people"} and can't be undone.\nType "${words}" to go ahead: `);
  rl.close();
  return typed.trim() === words;
}

try {
  if (!EMAILS[app]) throw new Stop(`There's no email written for "${app}" yet. Its words go in scripts/launch-email/email.mjs.`);
  const link = values.link ?? `https://arborapps.co/${app}`;
  const api = () => resend(need("RESEND_API_KEY"));
  const people = () => waitlist(need("SUPABASE_URL", "SUPABASE_PROJECT_URL"), need("SUPABASE_SECRET_KEY", "SUPABASE_SERVICE_ROLE_KEY"));
  if (command === "preview") {
    const dir = values.out ?? path.join(tmpdir(), "arbor-launch-email");
    mkdirSync(dir, { recursive: true });
    writeFileSync(path.join(dir, `${app}.html`), html(app, link));
    writeFileSync(path.join(dir, `${app}.txt`), plain(app, link));
    say(`Written to ${dir}`);
  } else if (command === "check") await check({ api: api(), waitlist: people, say });
  else if (command === "add") await add({ api: api(), waitlist: people, say });
  else if (command === "test") {
    if (!values.to) throw new Stop("Say who the test goes to: --to you@example.com");
    await test({ api: api(), app, link, to: values.to, say });
  } else if (command === "send") {
    await send({ api: api(), app, link, confirm, say, today: new Date().toISOString().slice(0, 10) });
  } else throw new Stop("Say what to do: preview, check, add, test or send. See docs/launch-email.md.");
} catch (e) {
  console.error(e instanceof Stop ? e.message : e);
  process.exitCode = 1;
}
