// The few things we ask of Resend and Supabase. `call` can be swapped for a pretend one in tests.

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export function resend(key, call = fetch, pause = 150) {
  async function ask(method, path, body) {
    for (let go = 0; ; go++) {
      await wait(pause); // Resend takes ten requests a second.
      const r = await call(`https://api.resend.com${path}`, {
        method,
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        ...(body && { body: JSON.stringify(body) }),
      });
      if (r.ok) return r.json();
      const said = await r.text();
      if (r.status === 429 && /rate_limit/.test(said) && go < 5) { await wait(1000 * (go + 1)); continue; }
      throw new Error(`Resend said no to ${method} ${path.split("?")[0].replace(/[^/]+@[^/]+/, "(address)")}: ${r.status} ${said}`);
    }
  }
  async function all(path) {
    const out = [];
    for (let after = ""; ; ) {
      const page = await ask("GET", `${path}${path.includes("?") ? "&" : "?"}limit=100${after && `&after=${after}`}`);
      out.push(...page.data);
      if (!page.has_more || !page.data.length) return out;
      after = page.data.at(-1).id;
    }
  }
  return {
    contacts: () => all("/contacts"),
    onList: (segment) => all(`/contacts?segment_id=${segment}`),
    contact: (id) => ask("GET", `/contacts/${id}`),
    addContact: (email, source, segment) => ask("POST", "/contacts", { email, properties: { source }, segments: [{ id: segment }] }),
    putOnList: (id, segment) => ask("POST", `/contacts/${id}/segments/${segment}`),
    note: (id, properties) => ask("PATCH", `/contacts/${id}`, { properties }),
    broadcasts: () => all("/broadcasts"),
    createBroadcast: (b) => ask("POST", "/broadcasts", b),
    sendBroadcast: (id) => ask("POST", `/broadcasts/${id}/send`, {}),
    async findList(name) { return (await all("/segments")).find((s) => s.name === name)?.id ?? null; },
    async list(name) { return (await this.findList(name)) ?? (await ask("POST", "/segments", { name })).id; },
    async properties(keys) {
      const have = new Set((await all("/contact-properties")).map((p) => p.key));
      for (const key of keys) if (!have.has(key)) await ask("POST", "/contact-properties", { key, type: "string", fallback_value: "" });
    },
  };
}

/** The addresses people left, and where. Nothing else is read, and nothing is ever written back. */
export async function waitlist(url, key, call = fetch) {
  const rows = [];
  for (let from = 0; ; from += 1000) {
    const r = await call(`${url}/rest/v1/waitlist?select=email,source&order=email&limit=1000&offset=${from}`, {
      headers: { apikey: key, ...(key.startsWith("eyJ") && { Authorization: `Bearer ${key}` }) },
    });
    if (!r.ok) throw new Error(`Supabase wouldn't give the waitlist: ${r.status} ${await r.text()}`);
    const page = await r.json();
    rows.push(...page);
    if (page.length < 1000) return rows;
  }
}
