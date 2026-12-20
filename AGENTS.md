<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

## Design

Arbor's shared guides live in [`shared/`](../../shared/README.md): the principles and
contracts every Arbor app and website follows. Read its README, and the guide for any
shared feature you touch, before designing or building it.

- Made, not generated: build from Arbor's own parts (Paper and Ink, sentence case, the
  app's colour on one thing, the guide drawn as a character, glanceable marks, the source
  dot), never from generated defaults. No labels over headings, no sparkles except as the
  guide's mark, no rows of identical icon cards or stat tiles, no coloured side stripes,
  no decorative gradients, glass or glows, no arrows on buttons, no hype words or made-up
  data. See [The Arbor look](../../shared/design-system/arbor-look.md).
- Polish before done: concentric corners, alpha borders, one hue per colour scale in
  OKLCH, eased gradients, tinted shadows, matched icon weight, one-line buttons, buttons
  that answer, urgency in words, one highlight per screen, and for the web
  multiply-blended product photos, `svh` full screens, nothing scrolling sideways, a
  visible focus ring, hanging quote marks, and meta tags with a preview image. Run the
  checklist in [Polish](../../shared/design-system/polish.md) before a page is called
  done.
