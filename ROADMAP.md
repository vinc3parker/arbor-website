# Roadmap

What's open in arbor-website. Finished work lives in git history and pull requests, not here.

## Now
- **Arbor Planner: see its own roadmap.** [`docs/planner-roadmap.md`](docs/planner-roadmap.md) holds everything open on it. What has to be done before it launches is under Now there. `added: 2026-12-27` `blocks: Planner launch`

## Next
- **Turn Aevo's and Salus's links back on when they work.** Salus's (`testflight.apple.com/join/fk1Pbagw`) opens, but said on 27 Dec that it isn't accepting new testers, so it's closed on the site too. The old TestFlight link (`testflight.apple.com/join/U6JcFCB7`) is dead, so since 27 Dec the site gives no link for Aevo and shows the day it's planned for. `closed` on Aevo in `src/content/roadmap.ts` does that, whatever the `app_states` row in Core says. When there's a link that works: put it in that row (Arbor Admin), take `closed` off, and open it from the site on an iPhone. On launch day also put `out: true` on Aevo: that brings the membership offer back to the banner, which points at the waitlist until then, and opens the free trial on the Prices page. Two live blog posts in Core's database still have the dead link (don't edit the old migrations they came from). Then take the item off arbor-grove's roadmap. `added: 2026-12-27` `needed-before: Aevo App Store launch`
- **Dates for the other apps.** Aevo (15 January) and Thrive (29 January) have one, from the shared naming guide. Add `release` in `src/content/roadmap.ts` when Vince sets one, and every page picks it up. `added: 2026-12-27`
- **Sign up once as a real new person.** The username box and its taken-name check are live and answer correctly, but nobody has made a real account through them, so the confirmation email and the way back from it haven't been seen working. Vince's mate signing up at `/login?mode=signup` can be the test; then ask them to coach by username in Grove. `added: 2026-12-27` `needed-before: inviting the team`
- **Say people can cancel within 14 days.** The website's terms don't mention the 14-day right to cancel that UK rules generally give people who buy online. First check what the Stripe payment page says. Then add it to the Terms and the checkout, including what happens when someone starts using the membership straight away. Core's terms template has the same blank (`[[CANCELLATION_TERMS]]`). `added: 2026-12-23` `needed-before: launch`
- **Connect step: remove "Not now" and say it sooner.** Brand guide 8.3 (22 Dec) says every app is part of one system with no opting out, said before the account is made. `ConsentForm.tsx` still has a "Not now" button, and nothing says it before sign-up. `added: 2026-12-22`
- **Ask separately before health information is shared between apps.** Suggested, not decided: a required yes may not count as consent for health and wellbeing information (UK GDPR Art. 7(4)). Without the extra yes it would stay in the app where it was shared. Needs Vince's decision, then Core and this site together. `added: 2026-12-22` `needed-before: launch`
- **What Arbor knows: show everything, or soften the promise.** The account page and the sharing screen say "You can see and remove anything", but Core's overview and download leave out body goals, focus sessions, calendar connections, the worries Salus keeps and more. The fix is in arbor-core (`src/modules/account/dataOverview.service.ts`). The homepage no longer makes this promise. `added: 2026-12-22`

## Later
- **Lint errors already on main.** `npx eslint src` fails on `src/components/home/GoldenForest.tsx` (modifies `gl` from a hook, two errors) and `src/components/profile/CountryRegionFields.tsx` (setState in an effect). Found 20 Dec while finishing PR #24. `added: 2026-12-20`
- **Brand v2.7: the two forest scenes.** The Why Arbor walk and the 3D guides room keep the old green world. Redesign or retire them to match Honey, Ink and Paper. `added: 2026-12-22`
- **Brand v2.7: images on the app pages.** Replace the AI-made guide photos (`public/images/guides/*-card.png`), or have Vince approve them into the picture library (brand guide 6.5), and retake the Aevo, Salus and Nura screenshots without the developer button. `added: 2026-12-22`
- **Legal review, as the company grows.** Decided 22 Dec to launch without one. The questions are in `docs/legal-five-promises-draft.md`. `added: 2026-12-22`
- **Remove components nothing uses.** AboutSection, AppContentSection, AppsSection, AppWorld, GuideSparkles, `home/HomeHero`, `HomeStory`, `ScatteredLife`, `WholeLifeTree`, and a few old guides-room parts. `added: 2026-12-22`

## Parked
- **Privacy policy: what's backed up, and what stays on the phone.** PR #50, finished. Core's backup store is live and Thrive's backup is on its `dev`, but not released. Merge this just before the Thrive release that has the backup: until then it isn't true, and after that the policy has to cover it. It goes in before arbor-core #117. Left: bring it up to date with main, look at the pages in a browser, set the policy's date (now 28 December 2026) to the day it goes live, and the same date in arbor-core #117, then merge. Its pull request should also remove this entry. `branch: docs/privacy-backup` `parked: 2026-12-27` `needed-before: the Thrive release with the backup`
- **Account: keep the app, say where membership was bought, free wording for every app.** PR #15. Goes with arbor-core #83 and arbor-shared #8. Left: bring it up to date with main, review, merge. `branch: site/account-bought-in` `parked: 2026-12-20`
- **Lead with each app standing on its own.** PR #14. Left: bring it up to date with main (it overlaps the v2.7 homepage, menu, footer and guides page, so expect conflicts), review, merge. `branch: site/standalone-apps-message` `parked: 2026-12-20`

## Ideas
