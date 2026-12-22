# Roadmap

What's open in arbor-website. Finished work lives in git history and pull requests, not here.

## Now
- **Arbor Planner launch date.** 3 or 17 January, decided on Mon 28 Dec against the test in `docs/arbor-year.md` §12. `added: 2026-12-20` `blocks: Planner launch`
- **Arbor Planner: AA contrast pass and a real-phone test.** Only checked at phone width in a desktop browser so far. `added: 2026-12-20` `needed-before: Planner launch`
- **Arbor Planner: verify or soften the `[check]` claims.** The evidence list in spec §10.4, the Safari storage claim (§9.1) and the photo library terms (open question 7). `added: 2026-12-20` `needed-before: Planner launch`
- **Arbor Planner: plans follow a goal's place, not the goal.** Take one of the three out in `Ch4-S2` after writing plans, and the goals below it move up and pick up the wrong plan, sureness score and first step (answers are kept as `c4.plan.0`, `c4.honest.0`, `c6.first.0`). `added: 2026-12-22` `needed-before: Planner launch`

## Next
- **Arbor Planner: crossing out on the lines still without it.** "Instead, I'll…" in `Ch4-S2b`, and the words on the board's tiles. Changing an "instead" also has to keep page 19's "Not this year" right. `added: 2026-12-22`
- **Arbor Planner: small wording and layout fixes.** First steps say "in the next seven" days but land in the first week of January when written in December; "learned to stop" or "learned to say no" as the year's name suggests the Open Book, "a year of learning"; some buttons wrap onto two lines at phone width. `added: 2026-12-22`
- **Arbor Planner: Across your life dots.** The person sets "How much does each part matter to you?"; the book shows Arbor's suggestion only. `added: 2026-12-20`
- **Arbor Planner: saving to an Arbor account.** The `Ch6-S6` "What goes to your Arbor account" screen and the Core reshape of `POST /api/year-plan` (spec §11.3). Needs Vince's approval for the migration; the long view's field shapes wait for the Aevo work. Update the privacy policy's Planner section before it ships. `added: 2026-12-20`
- **Arbor Planner: open questions 14 and 15.** Whether the account screen's switches all start on, and where the check-in wish is asked. `added: 2026-12-20`
- **Arbor Planner: key dates and holidays in the book.** Public holidays for the person's country as a lighter printed layer on page 26, and a full-year calendar on page 29 (one of the three notes pages, so the book stays 32 pages). Holidays are facts, not their writing, so they don't break "Arbor never writes for them". Country is one chip in `Ch6-S3` Your dates, guessed from the browser's language; the holidays are a table bundled with the site, so nothing leaves the device. Update spec §5.7 and §6.1 first. `added: 2026-12-21`
- **Arbor Planner: the year as a tree.** A goal map page on page 28 (a notes page today), Arbor's own and never called a mindmap: roots are their values (Part II), the trunk is "This year is for…", the three are branches, "most weeks" and the first step are twigs, and the 2028 and 2031 lines are the crown. Built only from what they've already written, so no new step. Draw the board on the "Arbor Year design" canvas first; a candidate second fridge page. `added: 2026-12-21`
- **Sage needs a new mark.** Its icon no longer sits with the redrawn Kith, Salus and Nura marks. Design it, then update the Sage app and both websites' brand icons. `added: 2026-12-21`

## Later
- **Lint errors already on main.** `npx eslint src` fails on `src/components/home/GoldenForest.tsx` (modifies `gl` from a hook, two errors) and `src/components/profile/CountryRegionFields.tsx` (setState in an effect). Found 20 Dec while finishing PR #24. `added: 2026-12-20`

## Parked
- **Account: keep the app, say where membership was bought, free wording for every app.** PR #15. Goes with arbor-core #83 and arbor-shared #8. Left: bring it up to date with main, review, merge. `branch: site/account-bought-in` `parked: 2026-12-20`
- **Lead with each app standing on its own.** PR #14. Left: bring it up to date with main, review, merge. `branch: site/standalone-apps-message` `parked: 2026-12-20`

## Ideas
