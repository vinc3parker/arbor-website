/**
 * An internal path to send someone to after signing in or up. Anything that
 * isn't a same-site path (including protocol-relative "//host") falls back to
 * the profile page.
 */
export function safeRedirect(value: unknown, fallback = "/profile"): string {
  if (typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return fallback;
  }
  return value;
}
