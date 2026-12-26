# Roadmap

What's open in arbor-website. Finished work lives in git history and pull requests, not here.

## Now
- **Arbor Planner launch date.** 3 or 17 January, decided on Mon 28 Dec against the test in `docs/arbor-year.md` §12. `added: 2026-12-20` `blocks: Planner launch`
- **Arbor Planner: AA contrast pass and a real-phone test.** Only checked at phone width in a desktop browser so far. `added: 2026-12-20` `needed-before: Planner launch`
- **Arbor Planner: verify or soften the `[check]` claims.** The evidence list in spec §10.4 and the photo library terms (open question 7). `added: 2026-12-20` `needed-before: Planner launch`
- **Arbor Planner: the photo search's key.** Set `PIXABAY_API_KEY` in Vercel (it's in `.env.local`, and real searches work there), and say in the privacy policy that the words searched for go to Pixabay. `added: 2026-12-26` `needed-before: Planner launch`

## Next
- **Arbor Planner: crossing out on the lines still without it.** "Instead, I'll…" in `Ch4-S2b`, and the words on the board's tiles. Changing an "instead" also has to keep page 23's "Not this year" right. `added: 2026-12-22`
- **Arbor Planner: small wording and layout fixes.** Some buttons wrap onto two lines at phone width. `added: 2026-12-22`
- **Arbor Planner: Across your life dots.** The person sets "How much does each part matter to you?"; the book shows Arbor's suggestion only. `added: 2026-12-20`
- **Arbor Planner: saving to an Arbor account.** Decided 23 Dec (spec §9.2, §5.8, §11.3): a draft in the browser until the end, then add the book to their Arbor account or save it as a PDF, then choose which lines their apps learn. The ending can be designed first. Needs Vince's approval for the Core migration; the long view's field shapes wait for the Aevo work. Update the privacy policy's Planner section before it ships. `added: 2026-12-20`
- **Arbor Planner: open questions 14 and 15.** Whether the account screen's switches all start on, and where the check-in wish is asked. `added: 2026-12-20`
- **Arbor Planner: a trip over the end of a month.** On the calendar (pages 26 to 29) one press can only go from the first to the last day of the same month, so 28 May to 3 June has to be put in twice. `added: 2026-12-26`
- **Arbor Planner: the year as a tree.** A goal map page, Arbor's own and never called a mindmap: roots are their values (Part II), the trunk is "This year is for…", the three are branches, "most weeks" and the first step are twigs, and the 2028 and 2031 lines are the crown. Built only from what they've already written, so no new step. It can take one of the three notes pages (32 to 34), and the calendar another. Draw the board on the "Arbor Year design" canvas first; a candidate second fridge page. `added: 2026-12-21`
- **Say people can cancel within 14 days.** The website's terms don't mention the 14-day right to cancel that UK rules generally give people who buy online. First check what the Stripe payment page says. Then add it to the Terms and the checkout, including what happens when someone starts using the membership straight away. Core's terms template has the same blank (`[[CANCELLATION_TERMS]]`). `added: 2026-12-23` `needed-before: launch`
- **Connect step: remove "Not now" and say it sooner.** Brand guide 8.3 (22 Dec) says every app is part of one system with no opting out, said before the account is made. `ConsentForm.tsx` still has a "Not now" button, and nothing says it before sign-up. `added: 2026-12-22`
- **Ask separately before health information is shared between apps.** Suggested, not decided: a required yes may not count as consent for health and wellbeing information (UK GDPR Art. 7(4)). Without the extra yes it would stay in the app where it was shared. Needs Vince's decision, then Core and this site together. `added: 2026-12-22` `needed-before: launch`
- **What Arbor knows: show everything, or soften the promise.** The account page and the sharing screen say "You can see and remove anything", but Core's overview and download leave out body goals, focus sessions, calendar connections, the worries Salus keeps and more. The fix is in arbor-core (`src/modules/account/dataOverview.service.ts`). The homepage no longer makes this promise. `added: 2026-12-22`
- **Arbor Planner: its own repo, attached to the website.** Move it to `websites/arbor-planner`, with its own deployment, and have the website pass `/year` through to it, as it does for Grove (`docs/zone.md` in arbor-grove) but with no sign-in check. It must stay on `arborapps.co/year`: books are saved in the browser per domain, so a new address would leave them behind. The homepage band needs its own copy of the cover and the year; the planner needs its own fonts, logo, page metadata and visit-count choice; its images move under `/year/`. Sign-in and saving to an account stay on the website, for the planner to call; review `src/lib/year` before moving any of it. Start once `feature/planner-review` and PR #35 are merged. If launch is 17 January, split before it; if 3 January, after. `added: 2026-12-25`

## Later
- **Lint errors already on main.** `npx eslint src` fails on `src/components/home/GoldenForest.tsx` (modifies `gl` from a hook, two errors) and `src/components/profile/CountryRegionFields.tsx` (setState in an effect). Found 20 Dec while finishing PR #24. `added: 2026-12-20`
- **Brand v2.7: the two forest scenes.** The Why Arbor walk and the 3D guides room keep the old green world. Redesign or retire them to match Honey, Ink and Paper. `added: 2026-12-22`
- **Brand v2.7: images on the app pages.** Replace the AI-made guide photos (`public/images/guides/*-card.png`), or have Vince approve them into the picture library (brand guide 6.5), and retake the Aevo, Salus and Nura screenshots without the developer button. `added: 2026-12-22`
- **Legal review, as the company grows.** Decided 22 Dec to launch without one. The questions are in `docs/legal-five-promises-draft.md`. `added: 2026-12-22`
- **Remove components nothing uses.** AboutSection, AppContentSection, AppsSection, AppWorld, GuideSparkles, `home/HomeHero`, `HomeStory`, `ScatteredLife`, `WholeLifeTree`, and a few old guides-room parts. `added: 2026-12-22`

## Parked
- **Account: keep the app, say where membership was bought, free wording for every app.** PR #15. Goes with arbor-core #83 and arbor-shared #8. Left: bring it up to date with main, review, merge. `branch: site/account-bought-in` `parked: 2026-12-20`
- **Lead with each app standing on its own.** PR #14. Left: bring it up to date with main (it overlaps the v2.7 homepage, menu, footer and guides page, so expect conflicts), review, merge. `branch: site/standalone-apps-message` `parked: 2026-12-20`

## Ideas
