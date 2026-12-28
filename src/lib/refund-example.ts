// The example beside the checkout's box: what someone would get back if they
// joined today and cancelled on day 5. Core works out the real thing the same
// way (arbor-core, src/modules/subscription/membershipRefund.ts).

const DAYS_USED = 5;

/** "£4.99" to "£4.19", for the month that starts today in the UK. */
export function backOnDay5(price: string, now = new Date()): string {
  const [y, m, d] = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(now).split("-").map(Number);
  // The same day next month, or its last day, as Stripe bills it.
  const next = Date.UTC(y, m, Math.min(d, new Date(Date.UTC(y, m + 1, 0)).getUTCDate()));
  const days = Math.round((next - Date.UTC(y, m - 1, d)) / 86_400_000);
  const paid = Math.round(Number(price.replace("£", "")) * 100);
  return `£${((paid - Math.floor((paid * DAYS_USED) / days)) / 100).toFixed(2)}`;
}
