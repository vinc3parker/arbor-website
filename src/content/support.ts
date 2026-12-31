/**
 * Where people write to Arbor for help. Shown on /support, the support link the
 * App Store gives for every app, so it has to be an inbox someone reads.
 */
export const SUPPORT_EMAIL = "hello@arborapps.co";

/** Opens an email with the things we ask for already laid out. */
export function supportMailto(): string {
  const body = ["The app:", "My phone:", "What happened:"].join("\n\n");
  return `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("Help with Arbor")}&body=${encodeURIComponent(body)}`;
}
