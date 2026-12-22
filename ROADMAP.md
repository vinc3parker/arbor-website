# Roadmap

What's open in arbor-website. Finished work lives in git history and pull requests, not here.

## Now
- **Arbor Planner launch date.** 3 or 17 January, decided on Mon 28 Dec against the test in `docs/arbor-year.md` §12. `added: 2026-12-20` `blocks: Planner launch`
- **Arbor Planner: AA contrast pass and a real-phone test.** Only checked at phone width in a desktop browser so far. `added: 2026-12-20` `needed-before: Planner launch`
- **Arbor Planner: verify or soften the `[check]` claims.** The evidence list in spec §10.4, the Safari storage claim (§9.1) and the photo library terms (open question 7). `added: 2026-12-20` `needed-before: Planner launch`

## Next
- **Arbor Planner: Across your life dots.** The person sets "How much does each part matter to you?"; the book shows Arbor's suggestion only. `added: 2026-12-20`
- **Arbor Planner: saving to an Arbor account.** The `Ch6-S6` "What goes to your Arbor account" screen and the Core reshape of `POST /api/year-plan` (spec §11.3). Needs Vince's approval for the migration; the long view's field shapes wait for the Aevo work. Update the privacy policy's Planner section before it ships. `added: 2026-12-20`
- **Arbor Planner: open questions 14 and 15.** Whether the account screen's switches all start on, and where the check-in wish is asked. `added: 2026-12-20`
- **Arbor Planner: key dates and holidays in the book.** Public holidays for the person's country as a lighter printed layer on page 26, and a full-year calendar on page 29 (one of the three notes pages, so the book stays 32 pages). Holidays are facts, not their writing, so they don't break "Arbor never writes for them". Country is one chip in `Ch6-S3` Your dates, guessed from the browser's language; the holidays are a table bundled with the site, so nothing leaves the device. Update spec §5.7 and §6.1 first. `added: 2026-12-21`
- **Arbor Planner: the year as a tree.** A goal map page on page 28 (a notes page today), Arbor's own and never called a mindmap: roots are their values (Part II), the trunk is "This year is for…", the three are branches, "most weeks" and the first step are twigs, and the 2028 and 2031 lines are the crown. Built only from what they've already written, so no new step. Draw the board on the "Arbor Year design" canvas first; a candidate second fridge page. `added: 2026-12-21`
- **Sage needs a new mark.** Its icon no longer sits with the redrawn Kith, Salus and Nura marks. Design it, then update the Sage app and both websites' brand icons. `added: 2026-12-21`
- **Make the wording about locks true.** The consent screen (`src/content/consent.ts`) and privacy policy section 2 say people can lock things in What Arbor knows. They can't: Arbor locks the most sensitive things itself. Take "or lock" out, or build the control in Core. Keep `legal.ts` in step with Thrive and Core's `legal/`. `added: 2026-12-22` `needed-before: publishing the v2.7 homepage`
- **Show the lock mark in What Arbor knows.** Core sends `locked` for each item and the consent screen promises a lock mark, but `DataCategoryCard.tsx` never draws it. `added: 2026-12-22` `needed-before: publishing the v2.7 homepage`
- **Google Analytics: ask first, and say so in the policy.** It loads on every page with no choice offered, while privacy policy section 10 talks as if there are no analytics yet. UK cookie rules normally need a yes first. `added: 2026-12-22` `needed-before: publishing the v2.7 homepage`
- **Back up "Only to help you" in the privacy policy.** Add a line saying what Arbor learns is used only to guide people, apart from security and the law. `added: 2026-12-22`

## Later
- **Lint errors already on main.** `npx eslint src` fails on `src/components/home/GoldenForest.tsx` (modifies `gl` from a hook, two errors) and `src/components/profile/CountryRegionFields.tsx` (setState in an effect). Found 20 Dec while finishing PR #24. `added: 2026-12-20`
- **Brand v2.7: the two forest scenes.** The Why Arbor walk and the 3D guides room keep the old green world. Redesign or retire them to match Honey, Ink and Paper. `added: 2026-12-22`
- **Brand v2.7: images on the app pages.** Replace the generated guide photos (`public/images/guides/*-card.png`), which guide 6.5 rules out, and retake the Aevo, Salus and Nura screenshots without the developer button. `added: 2026-12-22`
- **Remove components nothing uses.** AboutSection, AppContentSection, AppsSection, AppWorld, GuideSparkles, `home/HomeHero`, `HomeStory`, `ScatteredLife`, `WholeLifeTree`, and a few old guides-room parts. `added: 2026-12-22`

## Parked
- **Account: keep the app, say where membership was bought, free wording for every app.** PR #15. Goes with arbor-core #83 and arbor-shared #8. Left: bring it up to date with main, review, merge. `branch: site/account-bought-in` `parked: 2026-12-20`
- **Lead with each app standing on its own.** PR #14. Left: bring it up to date with main (it overlaps the v2.7 homepage, menu, footer and guides page, so expect conflicts), review, merge. `branch: site/standalone-apps-message` `parked: 2026-12-20`

## Ideas
