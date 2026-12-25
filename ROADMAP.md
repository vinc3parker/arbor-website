# Roadmap

What's open in arbor-website. Finished work lives in git history and pull requests, not here.

## Now
- **Arbor Planner launch date.** 3 or 17 January, decided on Mon 28 Dec against the test in `docs/arbor-year.md` §12. `added: 2026-12-20` `blocks: Planner launch`
- **Arbor Planner: AA contrast pass and a real-phone test.** Only checked at phone width in a desktop browser so far. `added: 2026-12-20` `needed-before: Planner launch`
- **Arbor Planner: verify or soften the `[check]` claims.** The evidence list in spec §10.4 and the photo library terms (open question 7). `added: 2026-12-20` `needed-before: Planner launch`

## Next
- **Arbor Planner: crossing out on the lines still without it.** "Instead, I'll…" in `Ch4-S2b`, and the words on the board's tiles. Changing an "instead" also has to keep page 23's "Not this year" right. `added: 2026-12-22`
- **Arbor Planner: small wording and layout fixes.** First steps say "in the next seven" days but land in the first week of January when written in December; some buttons wrap onto two lines at phone width. `added: 2026-12-22`
- **Arbor Planner: Across your life dots.** The person sets "How much does each part matter to you?"; the book shows Arbor's suggestion only. `added: 2026-12-20`
- **Arbor Planner: saving to an Arbor account.** Decided 23 Dec (spec §9.2, §5.8, §11.3): a draft in the browser until the end, then add the book to their Arbor account or save it as a PDF, then choose which lines their apps learn. The ending can be designed first. Needs Vince's approval for the Core migration; the long view's field shapes wait for the Aevo work. Update the privacy policy's Planner section before it ships. `added: 2026-12-20`
- **Arbor Planner: open questions 14 and 15.** Whether the account screen's switches all start on, and where the check-in wish is asked. `added: 2026-12-20`
- **Arbor Planner: key dates and holidays in the book.** Public holidays for the person's country as a lighter printed layer on page 30, and a full-year calendar. The book went to 36 pages on 24 Dec, so there's room: it can take one of the three notes pages (32 to 34). Holidays are facts, not their writing, so they don't break "Arbor never writes for them". Country is one chip in `Ch6-S3` Your dates, guessed from the browser's language; the holidays are a table bundled with the site, so nothing leaves the device. Update spec §5.7 and §6.1 first. `added: 2026-12-21`
- **Arbor Planner: the year as a tree.** A goal map page, Arbor's own and never called a mindmap: roots are their values (Part II), the trunk is "This year is for…", the three are branches, "most weeks" and the first step are twigs, and the 2028 and 2031 lines are the crown. Built only from what they've already written, so no new step. It can take one of the three notes pages (32 to 34), and the calendar another. Draw the board on the "Arbor Year design" canvas first; a candidate second fridge page. `added: 2026-12-21`
- **Sage needs a new mark.** Its icon no longer sits with the redrawn Kith, Salus and Nura marks. Design it, then update the Sage app and both websites' brand icons. `added: 2026-12-21`

## Later
- **Lint errors already on main.** `npx eslint src` fails on `src/components/home/GoldenForest.tsx` (modifies `gl` from a hook, two errors) and `src/components/profile/CountryRegionFields.tsx` (setState in an effect). Found 20 Dec while finishing PR #24. `added: 2026-12-20`

## Parked
- **Account: keep the app, say where membership was bought, free wording for every app.** PR #15. Goes with arbor-core #83 and arbor-shared #8. Left: bring it up to date with main, review, merge. `branch: site/account-bought-in` `parked: 2026-12-20`
- **Lead with each app standing on its own.** PR #14. Left: bring it up to date with main, review, merge. `branch: site/standalone-apps-message` `parked: 2026-12-20`

## Ideas
