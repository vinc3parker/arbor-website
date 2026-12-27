# Arbor Planner roadmap

What's open on the Arbor Planner (`/year`). Finished work lives in git history and pull requests, not here. What it is and why is in [`arbor-year.md`](arbor-year.md); the review most of this came from is in [`planner-review-2026-12-27.md`](planner-review-2026-12-27.md). When the planner gets its own repo, this becomes its `ROADMAP.md`.

## Now
- **Try saving and sharing on real phones.** Built 27 Dec and tried in Chrome and the iPhone Simulator. Still to try by hand, on an iPhone and an Android phone: a link opened inside Instagram and TikTok (does "Open this in Safari first" show, and are its steps right?), whether Instagram is in the share sheet for a picture, and what Save does if they carry on inside the app. `added: 2026-12-27` `needed-before: Planner launch`
- **The photo library's terms, for a board that's shared.** The board can now be shared and used as a lock screen, with Pixabay pictures in it. Check that's allowed as it is, or needs a credit. `added: 2026-12-27` `needed-before: Planner launch`
- **The privacy policy's date.** The line about sharing changed on 27 Dec, because the pictures can now have their words in them. When it goes live, change the policy's date, and make the same change in Thrive, which holds the main copy, and to the consent version in Arbor Core (see the top of `src/content/legal.ts`). `added: 2026-12-27` `needed-before: Planner launch`
- **The launch date.** 3 or 17 January, decided on Mon 28 Dec against the test in `docs/arbor-year.md` §12. `added: 2026-12-20` `blocks: Planner launch`
- **AA contrast pass and a real-phone test.** Checked at phone width in a desktop browser, and the ending in the iPhone Simulator. `added: 2026-12-20` `needed-before: Planner launch`
- **Verify or soften the `[check]` claims.** The evidence list in spec §10.4 and the photo library terms (open question 7). `added: 2026-12-20` `needed-before: Planner launch`
- **The photo search's key.** Set `PIXABAY_API_KEY` in Vercel (it's in `.env.local`, and real searches work there), and say in the privacy policy that the words searched for go to Pixabay. `added: 2026-12-26` `needed-before: Planner launch`

## Next
- **Ask the browser to keep the draft.** `navigator.storage.persist()` as they begin. Firefox shows a question for it, so leave it out there. A copy is already offered after Part I. `added: 2026-12-27`
- **The board as a print.** A4 or A3, from the spec. `added: 2026-12-27`
- **Somewhere to write in March, September and December.** The last page says to open the book again and see where they said they'd be, but the sealed book only lets them cross out. A few lines for each season would give them a reason to come back. `added: 2026-12-27`
- **Room for what can't be put down.** Page 31 asks what has to go, to make room. For someone caring for a parent the honest answer is often "nothing", and one of the things it offers back can be the very thing they can't leave ("My phone ringing", because it might be Mum). Let it also be something someone else could take on, or something to do less of. `added: 2026-12-27`
- **The proud line that goes with a goal.** Page 30 shows what they were proud of in page 7's order, so it may have nothing to do with the goal: "looked after Mum. I suppose" came up under "Two hours where nobody needs me". Show what it said about them instead, from the foot of page 7. `added: 2026-12-27`
- **Answers that never come back.** "One thing I'd do differently" (page 15), the second lesson (page 10) and "Side by side, I notice" (page 13, only used in Part II) are good answers that Parts VI and VII don't use. Page 15's belongs with the three or on page 31. The slips no longer promise it. `added: 2026-12-27`
- **Names that might hurt.** Anyone named on page 6 is offered as "Who knows you well?" and as a birthday to remember, so someone just out of a relationship is offered their ex both times. Let a name be left out once and stay out. `added: 2026-12-27`
- **The first step's day.** It's always the 1st of the month: a bank holiday in January, and at odds with a line like "Go and look at it on Sunday". Ask which day, or use the first Saturday as the weekly ones do. `added: 2026-12-27`
- **How long the looking back is.** By the contents' own times it's 29 of the 93 minutes before the first hopeful page, and there are around 100 questions in all. "What would you say to a friend" (page 9) and "What would a friend say" (page 13) are close to the same question. Count where people stop, part by part, before cutting anything. `added: 2026-12-27`
- **What the first screen says.** It doesn't say that it's free, that there's no account, or that it takes about an hour and a half over as many sittings as they like. One line would do. `added: 2026-12-27`
- **Photos land small on the board.** One or two photos to a colour leave it looking unfinished. Bring the first one in much bigger. `added: 2026-12-27`
- **The shelf in the new look.** It still has the old styling, and it's where the book file is kept. `added: 2026-12-27`
- **Bring the spec back in line.** `docs/arbor-year.md` §1 still promises "what this year is for, and what it's not for" and "a dated first step this week". Principle 5 says there are no letter counts, but the slips say "Room for 17 more letters". `added: 2026-12-27`
- **Crossing out on the lines still without it.** "Instead, I'll…" in `Ch4-S2b`, and the words on the board's tiles. Changing an "instead" also has to keep page 23's "Not this year" right. `added: 2026-12-22`
- **Small wording and layout fixes.** Some buttons wrap onto two lines at phone width. `added: 2026-12-22`
- **Across your life dots.** The person sets "How much does each part matter to you?"; the book shows Arbor's suggestion only. `added: 2026-12-20`
- **Saving to an Arbor account.** Decided 23 Dec (spec §9.2, §5.8, §11.3): a draft in the browser until the end, then add the book to their Arbor account or save it as a PDF, then choose which lines their apps learn. The ending can be designed first. Needs Vince's approval for the Core migration; the long view's field shapes wait for the Aevo work. Update the privacy policy's Planner section before it ships. `added: 2026-12-20`
- **Open questions 14 and 15.** Whether the account screen's switches all start on, and where the check-in wish is asked. `added: 2026-12-20`
- **A trip over the end of a month.** On the calendar (pages 26 to 29) one press can only go from the first to the last day of the same month, so 28 May to 3 June has to be put in twice. `added: 2026-12-26`
- **The year as a tree.** A goal map page, Arbor's own and never called a mindmap: roots are their values (Part II), the trunk is the year, the three are branches, "most weeks" and the first step are twigs, and the 2028 and 2031 lines are the crown. Built only from what they've already written, so no new step. It can take one of the three notes pages (32 to 34), and the calendar another. Draw the board on the "Arbor Year design" canvas first; a candidate second fridge page. `added: 2026-12-21`
- **Its own repo, attached to the website.** Move it to `websites/arbor-planner`, with its own deployment, and have the website pass `/year` through to it, as it does for Grove (`docs/zone.md` in arbor-grove) but with no sign-in check. It must stay on `arborapps.co/year`: books are saved in the browser per domain, so a new address would leave them behind. The homepage band needs its own copy of the cover and the year; the planner needs its own fonts, logo, page metadata and visit-count choice; its images move under `/year/`. Sign-in and saving to an account stay on the website, for the planner to call; review `src/lib/year` before moving any of it. Start once `feature/planner-review` and PR #35 are merged. If launch is 17 January, split before it; if 3 January, after. `added: 2026-12-25`

## Later

## Parked

## Ideas
