// The words of the "it's open" emails, one per app, and how they're laid out.
// Brand guide 10.5: from Arbor, one job, one button, reads well as plain text, a way out in every footer.

/** mail.arborapps.co is the address set up in Resend. */
export const FROM = "Arbor <hello@mail.arborapps.co>";
/** It has no inbox, so replies go to the address the website already gives for contact. */
export const REPLY_TO = "vinc3.parker@gmail.com";
/** Resend swaps this for each person's own stop link. */
export const STOP = "{{{RESEND_UNSUBSCRIBE_URL}}}";

const SITE = "https://arborapps.co";
const INK = "#0A0A0A";
const PAPER = "#F6F5F2";
const STONE = "#686052";

// Aevo: approved by Vince, 27 December 2026. Ask again before changing the words.
export const EMAILS = {
  aevo: {
    name: "Aevo",
    subject: "Aevo is open",
    preview: "You asked us to tell you.",
    heading: "Aevo is on the App\u00a0Store",
    body: [
      "You asked us to tell you when it opened.",
      "About now, the plan for the year meets the actual year. Aevo is a training coach that expects that. It puts your running, gym and sport in one plan, and when a day falls through, it helps you work out what to move.",
    ],
    button: "Get Aevo",
    after: "It’s for iPhone and free to download. You’ll need an Arbor account, which is free too.",
    // The app's colour, on the one thing to press.
    fill: "#D4FF00",
    icon: `${SITE}/brand/arbor_aevo_icon_full_512.png`,
  },
};

const REPLY = "If something isn’t right, reply to this. A person reads it.";
const WHY = "You’re getting this because you asked to hear when Arbor apps open. We’ll write again when the next one does.";

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function plain(app, link) {
  const e = EMAILS[app];
  return [e.heading, ...e.body, `${e.button}: ${link}`, e.after, REPLY, "Arbor", "--", WHY, `Stop these emails: ${STOP}`, `Privacy policy: ${SITE}/privacy`].join("\n\n").replace(/\u00a0/g, " ");
}

export function html(app, link) {
  const e = EMAILS[app];
  const font = "font-family:Poppins,'Helvetica Neue',Helvetica,Arial,sans-serif";
  const p = (text, more = "") => `<p style="margin:0 0 20px;${font};font-size:17px;line-height:1.6;color:${INK};${more}">${esc(text)}</p>`;
  return `<!DOCTYPE html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${esc(e.subject)}</title>
</head>
<body style="margin:0;padding:0;background:${PAPER}">
<div style="display:none;max-height:0;overflow:hidden">${esc(e.preview)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${PAPER}"><tr><td align="center" style="padding:40px 24px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px"><tr><td align="left">
<img src="${e.icon}" alt="" width="64" height="64" style="display:block;border:0;border-radius:14px;margin:0 0 28px">
<h1 style="margin:0 0 20px;${font};font-size:30px;line-height:1.2;font-weight:600;color:${INK}">${esc(e.heading)}</h1>
${e.body.map((t) => p(t)).join("\n")}
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 28px"><tr><td style="background:${e.fill};border-radius:14px"><a href="${esc(link)}" style="display:inline-block;padding:16px 28px;${font};font-size:17px;line-height:1.2;font-weight:600;color:${INK};text-decoration:none;white-space:nowrap">${esc(e.button)}</a></td></tr></table>
${p(e.after)}
${p(REPLY)}
${p("Arbor", "font-weight:600")}
<div style="border-top:1px solid #DAD8D2;margin:32px 0 0;padding:20px 0 0;${font};font-size:14px;line-height:1.6;color:${STONE}">${esc(WHY)}<br><a href="${STOP}" style="color:${STONE};text-decoration:underline">Stop these emails</a> &nbsp; <a href="${SITE}/privacy" style="color:${STONE};text-decoration:underline">Privacy policy</a></div>
</td></tr></table>
</td></tr></table>
</body>
</html>
`;
}
