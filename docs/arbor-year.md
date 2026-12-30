# Arbor Planner

A free, reflective year planner at **arborapps.co/year**. You sit down for about an hour,
in seven parts you can spread across sittings. You look back at the year behind you, see who
you are now, picture an ordinary day five years from now, and work back to what this year is
for. As you write, you fill a real book, **"My 2027"**: 38 A5 pages in your own words, which
you seal at the end and keep on your shelf. Only on the last steps is your writing sorted
into the eight parts of life, and only then do the Arbor apps appear.

Written 19 Dec 2026. **This replaces the 16 Dec spec** (the quiz: scores, seeds, an "Explorer
year" result). That version is built on the branch and stays in git history. Section 13 says
what carries over.

- **Design:** the canvas "Arbor Year design", https://claude.ai/artifact/KbJRBpUjAdkFNbeJfBSMvx
  (private to Vince). Every screen and book page named here is a board there. Where this spec
  and the canvas disagree, the canvas wins on look and this spec wins on behaviour.
- **History:** every decision, with its date, is in the design decisions log
  (`arbor-year-design-decisions.md` in the Arbor side-session notes folder).
- **Research:** "Arbor Year planner research" (same folder, `reports/`), with its notes.
- **Name:** the product is **Arbor Planner**. The book is **My 2027** (My 2028 next year). The
  address stays `/year`. Repo names (`src/app/year`, `src/lib/year`, the branches) stay as they are.

---

## 1. What people leave with

**In their head**
1. I know who I am right now.
2. I can see where I'm heading.
3. I know what this year is for, and what it's not for.
4. I know what will get in my way, and what I'll do about it.
5. I'm at peace with the year behind me.
6. I've already started: there's a dated first step this week.

**In their hands**
- **The book, My 2027.** 38 A5 pages, as a PDF to keep or print. It's the hero of the product.
- **A sheet for the fridge**: the three that happen, and each one's week.
- **The board**, a 3×3 grid of ordinary days, as a book page, a print (A4/A3) and a phone lock screen.
- **Their dates in their own calendar:** first steps, the seasons, and
  the birthdays and dates they added.
- **Optional:** their three goals carried into Arbor, and a "tell me" for the matching apps.
- **A picture to share**: their book, their stars, their board or their three. They see it, words and all, before it goes anywhere.

---

## 2. Principles

1. **Reflection first, life areas when they look forward.** The planner isn't built around the apps. Parts I to
   III never mention the eight areas: nobody remembers a year, or pictures a day, by category. They first appear as
   the branches of the five-year map that opens Part IV (changed 26 Dec, Vince: seeing the whole of a life helps
   when planning it), in plain words with no app names. The app guides still appear only at the very end.
2. **Arbor's own.** No other planner's or creator's names, layouts, section titles or imagery.
   Never name another planner or creator in the product or its marketing. No sealed-letter
   or magic-school look, nothing that reads as Harry Potter. Covers, constellations and marks
   are all Arbor's own designs.
3. **Nothing is optional.** Every step is part of it, including the hard part, the letter from
   future you and who's in your corner. People still choose *within* a step: words, own photo
   or library photo for a tile; "keep it brief" on the hard part; "no one yet, I'll find
   someone by ___" in who's in your corner.
4. **Arbor never writes for them.** It shows their own earlier writing as material, offers
   chips and a gentler question if they're stuck, and never fills a line. No AI writing,
   suggesting or summarising in v1.
5. **The space is the limit.** People write straight onto a book page at its printed size.
   When the page is full, that's it. There are no character counters. Each step's room is
   deliberate (one line for the year's name, more for the hard part).
6. **The ink dries.** Writing is wet and freely editable while you're in a chapter. Finishing
   the chapter dries it. After that, changes are crossings-out (section 6.3).
7. **Deleting is never locked.** Permanence is about editing, never about removal. A page or a
   whole book can be deleted at any time.
8. **Honest about the evidence.** Each chapter says why it's there, at the strength the research
   supports, and the product never claims more (section 10).
9. **Phone first.** Most people will arrive from Instagram or TikTok on a phone. The canvas
   screens are 390×844.

---

## 3. Look and feel

**The setting** is a warm room at night: a natural wood table, low lamplight, something hot to
drink, soft clothes. It's a tone, not a set of props: no literal wood panels, parchment
textures or wax-letter imagery in the app.

| Element | Value |
| --- | --- |
| Room | deep cocoa `#231915`, with a soft pool of warm lamplight |
| Accent | lamplight amber `#e0a866` |
| Text on the room, buttons | cream `#f3e7d3` |
| Book paper | `#efe6d3` on screen, cream stock `#f6efe0` in the PDF |
| Ink accent in the book | brown `#8a4f1c` |
| Arbor's voice | Poppins |
| Their writing and the book | Newsreader |

- **Covers.** Each December brings three new covers, each a genuinely different picture of one
  year (22 Dec, Vince: three strong ideas, not six patterns). The 2027 set is **Rings** (a tree's
  year on forest green, a ring for each month, the outside one in Honey), **Daylight** (a
  sunrise on midnight blue with a ray for every week, as long as that week's days are in London; it was
  a row of bars for a few hours, but that read as a chart, not a picture) and **Leaves** (one
  stem on clay, a leaf for each month in its season's colours). They're worked out in
  `src/lib/planner/covers.ts`, so the page and the pictures draw the same book. They're made like a book, too (22 Dec, Vince): woven
  cloth, a groove by the spine, pages at the edge and one light from the top left, with Rings and
  Daylight pressed into the cloth and Leaves laid on as cut paper. "My 2027" is
  set on the cover itself, and their name is on a paper label stuck to it, everywhere the book is shown; Arbor's name is written "Arbor", never in capitals.
- **The band** (`lib/planner/lines.ts`, 27 Dec, Vince) is an optional strip of paper round the closed book with a line on it, wherever the book is shown, and on page 1 in print. There's one line for each Arbor persona: *Locked in* (Kai), *See how good I can get* (Jess), *This one's for me* (Ellie), *Back to myself* (Dev), *Room to breathe* (Priya), *In my own time* (Sam); and two for people we haven't thought of: *Taking it easy* and *Say yes more*. A new one must be 22 letters or fewer, give away nothing private and not sound like struggling, because it's seen by whoever the picture is shared with. They can't write their own. Which one they chose is never counted: the privacy policy says their choices stay in the browser.
  Covers are a yearly release, and a marketing moment ("the 2028 books are out"). The first 2027
  set (Contour, Tide, Marmalade, Meadow, Kiln, Weave) is no longer offered; a book begun with one
  keeps it. Any colour that follows the cover (chapter marks, the year ring) needs a palette per cover.
- **The guide is simply "Arbor":** a calm, plain voice that walks them through. There's no
  character bust and little of the app guides' talk.
- **Motion.** Screens and blocks fade up 8px over 0.5s, 80ms apart. Everything is still under
  `prefers-reduced-motion`. (The ink, liquid and dissolve entrances were tried and dropped.)
  The only other motion: the constellation's twinkle and the seal press, both still under
  reduced motion.
- **Accessibility.** A visible focus ring everywhere, one primary button per screen, full
  screens in `svh`, every tap target reachable by keyboard, and text contrast at WCAG AA on
  the room and on paper.

### 3.1 Phones, tablets and laptops (19 Dec)

It's the same hour and the same steps on every screen. Only the frame changes. The canvas
has a Laptop page with eight screens at 1440 × 900.

| Width | Layout |
| --- | --- |
| Under 760px | One page at a time, as wide as the screen and as long as it needs to be, with the edge of the cover beside it. The slip comes up from the bottom. A swipe turns the page. |
| 760px and wider | The open book, two pages at a time (23 Dec, Vince). There is no separate writing screen, path or step list beside it. |
| **The open book** | The book is the whole app (23 Dec, Vince). **Begin My 2027** opens the signed book where it is, on whose book it is and the contents. Each part in the contents has a printed box that is ticked by hand once it's written; the next one is marked "Start here", or "Carry on where you left off". **Turning:** the bottom corners of the pages are turned up, with "Previous page" and "Next page" under them; the arrow keys and a swipe do the same. **Contents** is a divider tab at the top, behind the pages, so a page turns in front of it. **The ribbon bookmark** is stuck in the last page they've filled in, or the first page of a new book. It lies down that page and turns with it. From any other page its top sticks out of the book, on the side that page is, and pressing it goes there. Writing further on moves it; looking around, going back to change something, or finishing a part doesn't. **Any page can be looked at** before its part is reached. **Parts are written in order:** a place in a later part says which to finish first and offers to carry on writing. A part that already has writing in it stays open, so nobody is shut out of their own words. **Left for last:** the line that heads Parts I to IV (the name for the year, "Right now, I am", "In five years, I want to be", "This year is for") sums the part up, so it is faint until there is writing on the part's last page. A slip of paper lying on it says "Leave this one for last" and where to start, so it takes no room of its own (23 Dec, Vince); tapping the faint lines only makes the slip flash and shake. The slip isn't printed. The finish box asks for it too. One that already has writing never shuts. Under reduced motion the pages change with no turn. |
| **Writing in the book** | The planner should feel like a real one (23 Dec, Vince), so every page carries its own headings, prompts and ruled lines, enough to fill in on paper without help. Tapping a place brings **a slip of paper** with what it needs (the field, choices, ways to begin, a photo), laid on the opposite page so the line being written stays in view. Words go on the page as they're typed, and shrink a little before they run over. The slip offers the next place, and turns the page when it gets there. A pencil in the margin marks the next empty place. The last page of each part has a box, **Part I is finished**: its slip asks for the part's title line, then the ink dries and the contents ticks it. Part II stays to show the constellation. Page 35 is where the book is sealed. The places are listed in `lib/planner/places.ts`; the pages are `book/Pages.tsx` and the slips `Slips.tsx`. |

- **Keyboard.** ⌘↵ (Ctrl+↵) moves to the next place, Escape puts the slip away, and the arrow keys turn the page. The seal is press-and-hold, or Enter on
  the focused wax.
- **Reader.** `/year/book` shows every page at true A5 (559 × 794px at 96dpi). That page is
  also the print view and the PDF.

---

## 4. One book a year

- **One book for each year, made once.** Their 2027 planner is "My 2027", and there's only ever
  one (decided 19 Dec). The year always runs to **31 December**, wherever they start. Looking
  back always covers the last 12 months.
- **The main moment is late December and January.** Someone starting in, say, July still makes
  My 2027, with the half year left.
- **No casual edits after sealing, and no second copy to re-plan.** A sealed book can be opened
  to read, downloaded, crossed out in (dry ink, section 6), or deleted. Changing course mid-year
  happens in the Arbor apps, not in a new book.
- **Next year's book** opens next December: My 2028, with new covers.
- **Proposed:** from about October, offer to plan to the end of next year as well. (Not designed.)
- **Where "Choose your book" goes:** straight back into this year's book where they left off,
  if it isn't sealed. With no book this year, to Pick your book. With this year's book sealed,
  to the shelf, which shows "My 2028 opens next December" in place of a start button. A book
  file for a year they already have a book for can't be opened (unless it's that same book).
  - Deleting their book removes it, so they could then start that year again. Deleting is
    always theirs to do.
- **No June reset** (dropped 20 Dec, Vince: a nice idea, not a thing to build around). The
  season check-ins are the planner's only dates of its own. "Not this year" waits for next
  year's book, or for a chapter of life they're waiting for.

---

## 5. The flow

The canvas pages are: Opening, one page per chapter, Closing, and Empty pages. Each chapter
page has its app screens on top, the **not answered** version of each screen below that (what
someone sees on arrival), and the book pages that chapter writes underneath.

**The steps below are places in the book now** (23 Dec, Vince): there are no step screens, and no
separate start or finish screens for a chapter. The steps still say what each place asks and why.
Finishing a chapter dries its ink.

**Resuming.** Everything is kept as they go, so a refresh or a week away loses nothing. They come
back to where they left off, with one exception: **someone who stops after Chapter III always
resumes at the start of Chapter IV**, never on the dream (section 10).

### 5.1 Opening

| Screen (board) | What it does |
| --- | --- |
| **/year landing** (`Landing`) | "2027 is yours to write." and one button on the left, the three books on the right (cut back 22 Dec, Vince; the line says what you get, never how long it takes; on a phone the books sit between them). The books are only on show here, held like a hand of cards with the left one at the bottom and the right one on top; each lifts under the pointer (22 Dec, Vince: nobody realised they were choosing). "Start My 2027" fades the words and the fan spreads across the screen into Pick your book, as one movement (`handoff.ts`); someone with this year's book already begun goes straight back to it. The chapters, the research and where the writing is kept are said inside, where they matter. |
| **Pick your book** (`PickBook`) | The three books side by side under "Pick your book", with none picked for them. Pick one and the other two tip and drop off the screen, it comes to the middle, and a paper label floats down on to the cover, where they write their name (22 Dec, Vince). **Next** asks "What kind of year is it?" (27 Dec, Vince): press one of eight lines and a paper band with it on slips round the book, press it again to take it off, or leave the book plain. **Begin My 2027** starts the book, and the band comes off so it can open; **Change book** brings the other two back up. One line says the cover is theirs for the year once they begin. This replaced the carousel and the separate "cover locks" screen (22 Dec, Vince). |
| **Contents** (`Contents`) | The seven parts as the book's contents: the map of the hour. It gives no times (27 Dec, Vince). |


### 5.2 Chapter I · The year behind you (about 12 min, 10 steps)

Step numbers match the canvas.

- **Step 1** · **Start · Before you start** (`Ch1-S1`). "Get comfortable. Something warm to drink." Two
  things to know: the ink stays wet until you finish the
  chapter; one step asks about the hard part.
- **Step 2, as built (23 Dec, Vince):** a month is a short list, one thing to a line ("Went to Cape Town", "Ran Hoka Half"), with no symbol to type. Enter or a suggestion starts the next line, and an empty one is always waiting. The page has four ruled lines a month, a dot by each thing; when there's more than they hold, the things run on in smaller writing with the dot between. Each one is a choice of its own in "What I'll remember". "A quiet month" and a photo sit apart, below. The page says "Can't remember a month? Look back at its photos and calendar." An iPhone's HEIC photo opens in every browser: where the browser can't, a converter (`libheif-js`, LGPL, `lib/planner/heic.ts`) is fetched and runs on the device. A file that won't open says so.
- **How much a space holds** (`lib/planner/room.ts`, every page). Each line has a set space on the paper. Writing gets
  smaller as it fills, to 11.5px, and then the slip stops taking it, typed or pasted. From the last 20 letters it says
  "Room for 12 more letters", then "That's all there's room for", and suggestions that won't fit go faint. The room is
  worked out from the handwriting's own letter widths, so the page and the slip always agree. Writing from before there
  were limits is never deleted: it can be cut down, and the page ends it with "…". So does a page that repeats something
  written in full elsewhere. A new line beside a crossed-out one always shows whole; the old one is shortened if it must be.
- **Step 2** · **Month by month** (`Ch1-S2`). One small page per month, swiped through: the month, a few ruled
  lines, a slot for one of their photos, and "It was a quiet month" (which still counts as an
  answer). A strip of twelve months fills in as they go. Nudge them to open their own calendar
  or camera roll; **we never read either**.
- **Step 3a** · **What you'll remember: choose** (`WritingPage`). Their twelve months come back as cards: "In
  ten years, which of these will you still remember?" Up to three, plus "something that wasn't
  in a month".
- **Step 3b** · **Why they mattered** (`Ch1-S3b`). A why for each of the three.
- **Step 4** · **Who mattered** (`Ch1-S4`). A name and a line each, with room for five on the page.
- **Step 5** · **What you're proud of** (`Ch1-S4b`). "Something you did, not something that
  happened to you." Up to three, each with "I'm proud that I…" and room to say why, then one list:
  "What these show me about myself". It balances a chapter that is otherwise mostly what happened *to* them. The list
  shows again beside "Right now, I am…" (page 11), and each thing on it is offered on page 26, for when a goal gets hard.
  (Changed 23 Dec, Vince: "What it took" went nowhere, so it felt like adding things for the sake of it. A question stays
  only if its answer comes back later, or is worth reading in a year. "What got me through these, that I'll use again" was
  tried and dropped as an odd thing to ask. Books with "It took" answers keep them. "Show", not "teach": page 10 asks what
  the year taught them.)
- **Pages 8 and 9, as built (23 Dec, Vince):** the aim is reflection, not a list of what happened. So the everyday
  things are quick, with the why in the same line, and the hard parts get the room. They were 26 answers and 5 taps; now two short lists, two open answers and 5 taps.
- **Step 6** · **How I've been living** (page 8). Spare time, Moving, Learning, Money, Home: ring Good, So-so or Hard.
  Then **What lifted my ordinary days** (a short list, each with its why in the same line; asking how they felt, or what they gave, was tried and dropped) and
  **What wore me down** (the same: a short list of small things that kept coming back, each with its why. "How it left me
  feeling" and "What was really behind it" were tried and dropped: three questions about one small thing was too much, and
  the deeper look belongs on page 9). What lifted them is offered on page 24 to keep doing; what wore them down, to leave
  behind, where they say what they'll do instead. Only the part before "because" goes there, as the space is short.
- **Step 8** · **The hard parts** (page 9, a page of its own; Vince, 23 Dec). Page 8 is small, everyday things; this is for
  getting the year's hard things off their chest. One open space ("It doesn't have to be tidy"), because real answers are
  several things tangled together, and "one thing" or a box for each step made people sort their pain first. Then one
  step back, so the page doesn't leave them in it: "What I'd say to a friend who'd had this year".
  **It stays on that page.** Nothing quotes it, suggests from it, weighs it or uses it to pick the constellation or fill
  page 31, and a test holds us to that. When printing the book, they can leave those lines out. **Samaritans 116 123** is
  on both slips. There's no skip.
  Books with answers to the older questions (the little things grid, two questions on each part of life) keep both pages.
- **Step 9** · **What 2026 taught you** (`Ch1-S7`). Two lessons, "worth taking into 2027". What wore them down, and why, shows
  beside them. They come back when they write "This year is for…" (page 23). (23 Dec: cut to one, as a second looked like
  filler, then put back the same day. Vince had written two real and quite different ones.)
- **Step 10** · **Name the year** (`Ch1-S8`). Starter chips ("The year I…", "The year of…", "The year
  that…", "My own words"), then a title and one sentence. This heads Part I. **Finish Chapter I.**

After the chapter:
- **Finishing Part I (23 Dec, Vince).** The year ring draws itself on page 3, under the name, a month at a time, then the
  three moments beside it, and then "That's Part I, written" offers Part II. The ring stays on page 3 (and page 10).
- **How far they've come (23 Dec, Vince).** Six thin pills in the top bar, one for each part, each filling with the questions
  they've answered. They're nearly the same length, a little longer for the bigger parts, so the row doesn't lean to one side.
  Only finishing a part fills its pill. No number is shown. (One line across the bar, to the scale of the questions, was tried
  and dropped: Part I took over a third of it.)
- **One finish for each part (23 Dec, Vince).** The last answer in Parts I to IV leads back to the line that heads the part
  ("Next: name the year"), which turns the book to it, and "Finish Part I" is there. The box at the end of the part sends
  them the same way, or finishes the part itself if that line is already written. Before, "Finish Part I" opened a slip
  with the name questions and a second "Finish Part I".
- **Chapter I mark: the year ring** (`Ch1-S8b`).
- **Keep your book** (`Ch1-S9`), the early save offer, once (section 9.2): "Save to Arbor", or "Carry on".
- The ring's share story (`ShareRing`).

### 5.3 Chapter II · Who you are now (about 10 min, 5 steps)

1. **What your year says you care about** (`Ch2-S1`). A "From your year" card of their Chapter
   I moments above 24 values in Arbor's own plain words, plus "+ My own word". They tap 3–5,
   most important first; the order they tap is the rank. On page 11 the words are set out in six rows across the page,
   each a kind of thing, and the ones they choose get a pen ring with its number (23 Dec, Vince). There's no list
   under them saying the same again. Words of their own go under the rest once chosen.
2. **The one I want more of** (`Ch2-S2`, changed 23 Dec, Vince). They write in one of the words they ringed, large, on a
   line of its own; the five aren't printed again, as in a paper book they'd have had to copy them all out. In the app they
   tap one of the five and it's written in. Then "I lived it most when", "What kept me from more of it" and "In 2027, more
   of it looks like". What it looks like is offered as a goal on page 23, what kept them from it is offered for "What could
   stop me" on page 26, and their values are there for "It matters because" on page 25. (It was "lived, and not lived" for
   every value: up to ten boxes that nothing used. Books with those answers keep that page.)
3. **How I see myself** (page 13, rebuilt 24 Dec, Vince). Two things from the year, next to each other: **something I judge
   myself for**, and **something I handled well**. Each goes inward the same way: what I did, or kept doing; what was going on
   in my head; then what a friend would say about it (the first) or what that says about me (the second). One line under both
   finishes the page: "Side by side, I notice". It asks what they *did*, never what happened to them, so being splashed by a
   car only counts for what they did next. It's "something", not "a moment", so it can be one evening, a habit or a job they
   stayed in too long; the ways to begin show all three. It asks "what", not "why", which tends to bring excuses or going
   over and over it. The good one comes second so nobody ends on the bad one. What it says about them and what they notice
   show beside "Right now, I am…" (page 11); what they notice shows beside how others see them (page 14) and "what could stop
   me" (page 26). (Before this it was open questions about being alone, then a list of flaws: people couldn't tell
   what was being asked, or were asked for the verdict first.) Nothing on this page is offered to their apps, and the same
   tick box as the hard parts leaves the side they judge themselves for out of print.
4. **How others see me** (page 14, rebuilt 24 Dec, Vince). What people come to me for, then one real person: **someone who
   knows me well**, by name (the people from page 6 are there to tap). They'd thank me for; they'd tease me about, which
   gets to a real flaw without asking for one; they don't know that; and **I asked them, and they said**, the only line in the
   book someone else answers. Its slip has a short message to copy and send from their own phone: Arbor contacts nobody. That
   line can be written until the book is sealed, even after Part II is finished, and nothing waits for it. What they'd thank
   them for and what they said show beside "Right now, I am…" on page 11. (It asked what "the people close to me" would say,
   which is nobody in particular, and where that differs from how they see themselves and why, which page 13 now does.)
   Nothing here but what people come to them for is ever offered to their apps.
   Then **When I've left the room** (page 15, rebuilt 24 Dec, Vince): what I'd want to be said about me. Someone close to me
   would say; someone I work with would say (the first half of the career bridge); when I last gave them a reason to; and one
   thing I'd do differently. A scene gets a real sentence where "what I want to be known for" got "kind, reliable". The third
   line is the honest one: either they're already that person, or they've found the gap themselves, and the slip says to go
   on if nothing comes to mind. The one thing is offered as a goal on page 23. (Before 23 December the two pages were one of
   eight small questions. Books with those answers keep them, on pages 14 and 15.)
5. **Right now, I am…** (`Ch2-S5`). A portrait of 3–4 lines, with "your words so far" chips. This
   opens Part II. **Finish Chapter II.**

- **Chapter II mark: who I've been this year** (pages 16 and 17, 24 Dec, Vince; was `Ch2-S6`). See section 7. It comes from
  this part, not Part I: who they've been, not what happened. The left page is night sky from the start. Page 17 has one slip
  of paper on it, "Finish Part II, and your stars come out", and tapping the sky does the same.
  1. **Their stars come out**, one at a time: what they value, by name, the first the brightest. The one they want more of is
     fainter, still to brighten.
  2. **"Which of these were you this year?"** The three nearest figures, or all 22. Their stars move into each one as they try
     it. Arbor never chooses for them: a wrong guess about a year is a small miss, but one about who they are would sting.
  3. **"That was me."** Page 17 says who they've been, with their own words from this part, and Part III is offered.
  (It was the year they'd been living, picked by Arbor from Part I. Coming after pages about themselves, it was a recap of
  what happened.)

### 5.4 Chapter III · Five years from now (about 12 min, plus 5 for the letter)

> **26 December, evening: seven parts.** The book now narrows step by step: III What I want from life (everything they hope for, on the
> eight parts of life), IV Five years from now (my life in 2031, one
> ordinary day in it, a letter back), V My board (the four things they
> value most, and what each looks like), VI This year (the calendar, three from the map, Leave in 2026), VII Working back (to a week). Parts
> III, IV and V are built in that shape, and so is VI. VII still holds the old pages (working back, my week, the
> hard days, into the year) until each is reviewed. Answers live under their part: `c3.life.<area>`, `c4.date`, `c4.scene`, `c5.four`,
> `c5.board`, `c6.three`, `c6.plan`, `c6.leave`, `c7.plan`, `c7.first`.
>
> **Part III, what I want from life (rebuilt 26 Dec, Vince).** Pages 18 and 19, one map across both. It was called My life, with
> four ruled lines under each part, and read as a form. Now it's only bubbles: "My life" on the fold, the eight parts of life
> round it, and nothing else until they press one.
>
> - **Pressing a part grows a branch**, and they write on the end of it, on the page. There's no slip: the part's question is
>   under the line they're writing on.
> - **A branch can branch**, once ("Running", then "Sub-18 5k"). The first is a direction and the second something they could go
>   after. It's offered under the line ("Branch off this") and by a small plus beside the branches of the part they're in. Its
>   only question is "Anything in particular?" There's no third level: how to do it belongs to Parts VI and VII.
> - **Three to a part, and two off each of those.** At three the part's plus goes, and pressing it says so. The limit is to a part,
>   not the whole map, so work can't use up everyone else's room.
> - **It always fits.** A hope takes 32 letters and what's off it 24, and the writing gets smaller as the map fills (17 down to
>   12), so every place on it can be full (`lib/planner/map.ts`, held by a test). An empty part stays on the page and looks finished.
> - Clearing a line takes it off. One with something still branching off it stays until that's gone, so nothing is lost with it.
> - Once Part III is finished, each line can be crossed out and written beside on its own (`c3.life.health.1` is its second line).
> - **On a phone it's still the open book, close up** (Vince, 26 Dec: "it still looks like the web full book, it is just zoomed in to
>   one side"). The cover, the fold, the ribbon and the page edges are all there. One page fits the screen, and they drag to the
>   other. It opens on whichever page they came to. Pressing a part slides to where they'll write, and the line to write on is
>   full size. A drag only turns the page from the book's edge (`book/across.ts`). Tried and dropped: the map stacked down one
>   page, and both pages inside one page's frame.
> - Part VI's slip offers both levels. One that branches off another is named for both: "Running: Sub-18 5k".
>
> A part is kept as lines, `c3.life.<area>`, and what branches off a hope is on the lines after it, each begun with a tab. A book
> from before this reads the same.
>
> **Part IV, five years from now (rebuilt 26 Dec, Vince).** Pages 20 to 22. There was a page here that narrowed the map to five
> hopes and asked what's real by then. It's gone: the map says what they hope for and Part VI picks three of them, so it was a
> middle step that asked the same thing again. What was missing came before the Tuesday: somewhere for it to be.
>
> - **My life in 2031** (pages 20 and 21, Vince, 26 Dec). "If the next five years go the way I hope." One walk, from wide to
>   close: purpose, people, body and the bucket list, and then one day made out of them. The first question about each part is
>   the wide one, and the next goes closer in: what I get up to do each day and who it's for, then the best hour of it this
>   week; how things are with the people I love, then the last thing we did together; how I look after my body.
> - **Each part starts from the map.** Its slip offers that part's hopes to press if they've happened by then, up to two, and
>   the page shows them in bubbles beside the part's name. The bucket list takes three, ticked, from the rest of the map
>   (experiences, growth, money and home) or something of their own. A press each, with nothing to write. Every part of the map
>   is in one of the four (`THEN` in `content.ts`).
> - **How old we'll all be** is one row under People, with "What I don't want to leave until later with them" at its end.
> - **My perfect normal day** (page 21). "A Tuesday, with nothing special on." Each part asks about one moment ("It's eleven
>   o'clock. What are you in the middle of?") and shows what it's made from: the morning, their body; the daytime, their
>   purpose and its best hour; the evening, their people and the last time together. The answers are shown and never pasted in:
>   "I run most mornings" isn't a morning.
> - **A ring round the part that could start this year** ends it: morning, daytime or evening, and only a press (`c4.start`).
>   It's shown again when they choose the first of their three, so the day isn't only a daydream.
> - **A letter from my future self** (page 22, Vince, 26 Dec). Three pieces, each with its first words printed so it reads as one
>   letter: "Dear Vince, here's what happened." (its slip shows the hopes that have happened by then), "You never needed to worry
>   about" (shows what wore them down, from page 8) and "My advice, from here:" (shows the part of the day that could start this
>   year). Only what worked out: what nearly got in the way was a guess about a guess, and page 35 already asks what stops them.
>   The advice comes back on page 35, for a bad week. It was nine blank lines and one broad question.
> - Under the letter is "So in five years, I want to be…", asked with "Would you still say so if nobody ever knew?" When they
>   choose their three, the hopes they said have happened come first in the list, under "In your life in 2031", so it's which
>   part of that life starts this year. If they pressed none and ringed nothing, the first question shows this line instead, and
>   the next what page 15 says they'd do differently.
> - **What they don't want to leave until later comes back in the calendar** (pages 26 to 29), not among the three: "Ask Dad
>   about his twenties" needs a day, not a year's plan. When they say a month has room, its slip shows the line. They press a
>   day and tap it, and once it has a day it isn't brought up again (`later` on the date in `c6.dates`).
>
> **Cut 26 Dec (Vince), after filling it in:** "What I spend my days on" (the map and the Tuesday's daytime both ask it), "What
> makes that a good life, to me" (its answer came out the same as the part's last line, which took its nudge) and "Would I be
> glad to live this day?" (the page already asks for one they'd be glad of, and the answer never came back).
>
> **Also cut 26 Dec:** "Where I am, and who's with me" (the morning asks it now), "What I finally have time for" and "What I've
> stopped worrying about" (the new questions get at both), and two from the sketch that nothing used again: what I can do that I
> can't do now, and the trip I still talk about. Money has no part of its own: the day shows what it's for.
>
> Answers: `c4.scene.<purpose|hour|people|last|body>`, `c4.got.<purpose|people|body|list>` (lists of hopes, by the names Part VI
> knows them by), `c4.weekday.<part>.text`, `c4.start` and `c4.letter.<body|worry|advice>`. `c4.five`, `c4.letter.<place|nearly>`, `c4.scene.<got|see|time|worry|days|win>` and `c4.glad` stay in older books' files, but
> nothing shows them. Two pages came
> out, so every page after 21 moved, and an older book's bookmark moves with its page (`BOOK_VERSION` 2).
>
> **Part V, the board (rebuilt 26 Dec, Vince: "a lot more than just 8 photos").** Page 23 says what a vision board is (Vince, 26 Dec): somewhere
> to see the life they're working towards, and three lines on what goes on one, moments and not things first. Then one question: "What are the four
> things I value most in a good life?" (`c5.four`, in four fixed places, so a changed answer keeps its photos). The slip offers
> what they ringed in Part II, things you could take a photo of, and their own. The four are small cards in their colours, in the places they have
> on the two pages of the board, so the page shows what's coming. Each empty card shows an example ("Like family:
> everyone round one table"), gone once it's filled and never printed (Vince, 26 Dec). Each of the four is a card printed
> on pages 24 and 25 (`lib/planner/board.ts`, `book/Board.tsx`), a quarter of the board in a colour of its own, and it never
> moves (Vince, 26 Dec). Press one to fill it (`Find.tsx`, places `find.0` to `find.3`): the slip opens already searching for what they called it,
> with what they've written in Parts III and IV that goes with it to try next. Press a photo to put it on, and again to take it
> off. Or use their own photos, paste a picture copied from anywhere, or put it in words.
> Photos and words lie on top of the cards. A new one lands small, along the top or the foot of its card, so the name still
> shows, and nothing moves by itself after that. Drag a piece anywhere, over the fold too but never across it. Pressed, it has a
> handle at each corner to resize it, with the far corner staying put and a photo keeping its shape, and one above to turn it.
> "Crop" puts a handle on each edge instead, shows what's cut off faintly, and lets the photo be dragged or brought closer in
> its frame; "All of it" undoes that. "Add more" opens the card's search, for when photos cover it. The last piece touched lies
> on top, and belongs with whichever card it's put on. The few big words (`c5.words`) and the six
> kinds of thing to gather (`c5.see.<part>`) are gone; an older board keeps its photos and tiles where they were. On a phone it's
> the open book close up, as the map is (Vince, 26 Dec). A drag there slides the book, so a piece is pressed first to pick
> it up, and then dragging moves it. Held at the side of the screen, it takes the book along and over the fold. There is no back
> of the board and no "doing the work" tiles.
>
> **The photo search** is Pixabay's (26 Dec; Pexels has stopped giving out keys, and Unsplash's photos must be loaded from its own
> site, so they can't be kept in a book). `lib/planner/find.ts` is the only file that knows whose it is. A photo that fails is asked for once more, and a result that never loads is left out. An answer of ours that's an idea
> ("Security") is looked for as something you could photograph ("cosy home"). `year/photos` asks for the photos with the key, `PIXABAY_API_KEY`, and `year/photos/file` passes on the one they choose, so a copy is kept with the book.
> Its terms: remember a search for 24 hours, no linking to its files for good, say where the photos are from. Without a key the
> search isn't shown, and the other ways still work.

**Changed 26 Dec (Vince): Part III is now the picture alone**, four pages: the opener (18), the date and who's there
(19), an ordinary Tuesday (20) and the letter (21). Nothing in it is a goal. Later the same day the date moved onto
the opening page (18), the Tuesday to 19 and the letter to 20, and "In five years, I want to be" moved from the opener to
a page of its own at the end (21): it sums the part up, so it sits where they write it, as "this year is for" does in Part IV. "What I've done by then" and "what that
takes most weeks" moved to the map that opens Part IV, so the Tuesday is written before any goals and describes a day
they'd want, not a tour of what they've achieved. The notes below from 24 Dec describe the questions as they were.

Rebuilt 24 Dec (Vince): it works backwards, from what they've done, to what that takes most weeks, to the day it adds up to.
It was 36 things to fill in and is now about 25. "The kind of person who gets there" means what they do, never what they're
like: "write before work" can start in January, and "calm" can't.

1. **December 2031** (page 19). Their age and up to four people close to them, with the age each will be. The page adds the
   five years. **Nobody from "who mattered" is carried forward**, here or anywhere later: it can hold an ex, someone who has
   died, or a boss. Then **"What I don't want to leave until later with them"**, with those ages under it. It can become a goal.
2. **By then, I've…** (page 19). Three things they'll have done. The first is in their work, paid or not; the other two are
   anything else. No other question sorts them into a part of life: one is only asked for if it becomes a goal.
3. **"Ring the number of any I'd still want if nobody ever knew."** It's easy to write down what someone else would be proud
   of, and this is where they can tell. If they leave one out, the slip asks whose idea it was.
4. **Someone who's done that** (page 20). For each of the three, "So most weeks, I…", and whether they do it now: Already,
   Sometimes or Not yet. What more of their value looks like (page 12) shows beside the first.
5. **An ordinary Tuesday** (page 21). Morning, daytime, evening and night, with what they do most weeks quoted on the slip until
   it's somewhere in the day. These become scenes for the board. Then **"Would I be glad to live this day?"** Yes, Mostly or No.
   It's easy to want the result and not the life that gets there, so on "No" it says to change page 19, not the day.
6. **A letter from me in 2031** (page 22). The place and date, "Dear Sam,", the letter, **what nearly got in the way, and how I
   got past it**, and "Love, me".
7. **In five years, I want to be…** (page 18). One sentence, written last, with their three things under it.

**What comes back in Part IV:** what they do most weeks, unless they do it already, and what they don't want to leave until
later are on the list to ring three from (page 23), and a goal's slip says what it's on the way to (page 24). What nearly got
in the way shows when a goal gets hard (page 26).

There's no mark at the end: Part III runs straight into planning, and **never ends on a high**.

Gone: the page about work, with its four multiple-choice questions; the five parts of life in 2031; "I'm someone who…"; the
people around me; and who inspires me. Books that answered any of those keep the old pages 19 to 21.

### 5.5 Chapter IV · This year (about 14 min, 4 pages)

**Rebuilt again 26 Dec (Vince), as "Working back", six pages (22 to 27).** The 25 Dec version below read as forms: the
same label and line three times on every page. This one is built from objects, each growing out of the last.

1. **The five-year map (22–23).** A spread, with the part's band across the top. "December 2031, me, aged N" sits on the
   fold, and the eight parts of life branch from it: Health, Mind, People and Growth on the left; Purpose, Money,
   Experiences and Organisation on the right. Each branch has "by then, I've…" and "so most weeks, I…". Any can stay
   empty. They ring the ones they'd still want if nobody ever knew. Kept as `c4.map` (rows in the order of `MAP` in
   content.ts) and `c4.still`.
2. **Working back (24–25).** A spread. They choose three branches at most (`c4.three`; a goal is called by its "most
   weeks" line, or by the thing itself, and keeps its part of life, so nothing asks which part it belongs to). Each is
   a path across both pages that starts at the right with their own words from the map and is filled in going left:
   by December (`dec`), by September (`s1`), by March (`s0`), most weeks (`week`). The two season stops go into the
   calendar file with the check-ins.
3. **Leave in 2026, and my week (26).** What stays behind and what goes in its place; then one week drawn as a grid,
   a row for each of the three with its days ringed (`days`), so a crowded day shows.
4. **When it gets hard (27).** For each: what could stop me (`stop`) and "when it does, I'll" (`ill`). Then **"So this
   year is for"** (`c4.yearFor`), written last and on the last page, because that's when they know; then the finish box.

Gone on 26 Dec: the list of "what I could do in 2027" (the map is the wide look); "Do I do it now?"; "It matters
because" (the path starts from the 2031 line, which is the reason); "How sure am I, out of 10" and the smaller version;
"If I miss two weeks". The fridge sheet is now the year's line, the three and the week grid.


The 25 Dec notes, kept for the reasoning:

Rebuilt 25 Dec (Vince). It was a summary page first, then two years out, a list, plans and the hard days: the three
goals were printed four times, nothing had a finish line, and nothing sat in the year or the week. Now each page is one
piece of thinking, in the order you'd do it: go wide, narrow, say what done looks like, make room, plan for the hard
days. About 38 things to fill in, where it was about 45, and more of them are rings than sentences.

1. **What I could do in 2027** (page 23, under the part's heading). Everything, first: sixteen lines, already holding
   what the book gathered from Parts II and III in their own words, with the rest theirs to write. One faint line of
   nudges sits over the list: something to finish, to start, to learn, someone to see more of, somewhere to go, something
   to sort out, something just for fun. They're kinds of thing, not the eight parts of life, which wait for Part VI
   (principle 1); a list of things to "achieve" leans towards work, and these widen it. Writing a line asks nothing else.
2. **Ring three** (the same list). **Three at most, a hard limit.** The lines left unringed are "Not this year": there's
   no separate list. Only a line they ring is asked which part of life it's in. A goal's lines, sureness, first step and
   work tiles stay with it when the three change; take one out and its writing is kept aside, and comes back if they
   ring it again.
3. **My three** (page 24). For each: **"By December 2027, it's true that…"**, written as already true; then the way there,
   **"By March, I've…"** and **"By September, I've…"**, the months of the book's own season check-ins, so each check-in has
   something to check; then **"It matters because"**. A goal that's a practice can have a count ("six dinners"). What it's
   on the way to by 2031 shows on the slip. These go into the calendar file with the season dates.
4. **Leave in 2026** (page 25, top). After the narrowing, because they leave things to make room for the three. Chips from
   what wore them down in Chapter I. Each gets an "Instead, I'll…" line, written at one size with what it replaces. An
   "Instead" is a swap, not a goal: it isn't put on the list.
5. **My week** (page 25). For each of the three, **"Most weeks, I'll…"** (process goals are welcome) and the days, ringed.
   The days stand in columns down the page, so two goals on one evening show. This is where "does it fit my real week"
   is answered, by looking.
6. **When it gets hard** (page 26). For each: what's most likely to stop me ("in me, not out there"); "When ___, I'll ___";
   "If I miss two weeks, I'll…"; and how sure, out of 10, asked last. Under 7 opens "a smaller one you'd be surer of".
   The reason from page 24 is printed under them as "I'm doing it because", with nothing new to write. What kept them
   from more of their value, what they noticed on page 13 and the letter's "what nearly got in the way" show as quotes.
7. **This year is for…** (page 23, the part's heading). One line, written last. **Finish Chapter IV.**

**The fridge sheet** is no longer a page of the book: it's printed from it (`/year/book?page=fridge`), with what the
year is for, the three, and each one's week and days.

Gone on 25 Dec: the summary page; **two years out** ("By December" does its job a year closer, and a 2028 line came back
nowhere); "It moves me towards"; "Time comes from" (the week shows it); the monthly check (the season milestones replace
it); "What will help", a strength chip; "Keep doing"; and the "70% of the way" check, a yes-or-no with an obvious answer.
Nobody had used the planner, so no book keeps the old pages.

### 5.6 Chapter V · The board (about 8 min, 5 steps)

The board is always a **3×3 grid**: six scenes from their ordinary days, two tiles of them doing
the work, and a centre tile for the year ("2027 · This year is for…").

1. **Pick six scenes** (`Ch5-S1`). Short phrases taken from their Chapter III writing, grouped as
   "What you've done" and "Your ordinary weekday". Six at most. Tap a scene's words to
   trim them; the words stay theirs.
2. **Give each a picture** (`Ch5-S2`). Tile by tile, with a large preview. Each tile is one of:
   - **Words:** four colours (sage, paper, amber, dark).
   - **My photo:** from the phone.
   - **Find a photo:** from a free photo library. The search is the tile's own phrase, and only
     those words go to the library. The photographer is credited in the book.

   **No AI-generated images and no images scraped from the web.** Arbor's own illustration set
   is a later upgrade, not v1.
3. **Show the work** (`Ch5-S3`). Each of the three offers its weekly-work tile from Chapter IV;
   they choose two, or write their own.
4. **The back of each tile** (`Ch5-S4`). Tap a tile and "Turn it over". The back holds their own
   full words (or "Most weeks: …" for work tiles). Tiles tied to one of the three also show
   "What could stop me" and the "When…, I'll…" plan.
5. **Your board** (`Ch5-S5`). The board, then "One board, three ways": in your book (pages 27–28),
   a print (A4 or A3), your lock screen, or a picture to share (section 5.8). They choose it and see it first.
   **Finish Chapter V.**

> **Part VI, the calendar (26 Dec, Vince; redrawn that evening).** Pages 26 to 29, three months to a page. By now they have a map,
> a letter and a full board, and choosing three as if the year were empty would be a guess. So the year comes first: what it
> already holds. There's nowhere to write beside it. Each month is a calendar the width of the page, and what's on goes on the
> day itself, as a small drawing with a word or two under it (Vince: "just have icons on the dates"). It's filled in this order:
>
> - **The holidays are already in**, printed in brown with a drawing each.
> - **"Whose birthdays do you want to remember?"** (`born`) A name, the month, and then the day, which puts a cake on it and is ready
>   for the next. The people they've written about are offered. The page turns to each one as it lands.
> - **"What else is already fixed?"** (`held.<month>`) Pressing a day marks it at once; a second makes it the first and last, and
>   shades all of them. Then a few words, and a drawing: Trip, Wedding, Anniversary, Party, Exams or Other. Pressing a month on
>   the page opens this at that month. What they didn't want to leave until later (page 20) is offered here, with its own (a boot).
>
> Both slips lie on the page opposite the month, and each is only asked once on the way through: a quiet month asks for
> nothing. Two drawings at most on a day, theirs first. A name runs on over the empty days beside it. A trip over two months is
> marked in both. Their first steps and the dates to open the book again aren't on it: there's no plan yet.
>
> It was two pages, six months to each, with four lines to a month beside a small grid, and the name of each month to ring if there was
> room in it. The lines asked for writing nobody needed, and "is there room?" was twelve more questions. Both are gone;
> `c6.room` stays in the file of a book that has it.
>
> **Holidays** are facts, not their writing. `lib/planner/holidays.ts` works them out from each country's rules, so nothing is
> looked up and nothing leaves the device: the four UK nations (England and Wales are one), Ireland, the US, Canada,
> Australia, New Zealand and South Africa, and only the days the whole country has. The UK's have the days people plan around
> too: Pancake Day, Valentine's, Mother's Day, Easter Sunday, Father's Day, Halloween, Bonfire Night, Christmas Eve and New Year's Eve.
> Those can each be taken out, because not everyone wants Mother's Day in their book; a bank holiday can't. The country is
> guessed from the browser's time zone, then its language, and changed at the foot of any month's slip. Anywhere else gets
> none, never a guess. New Zealand's Matariki dates are a table that runs to 2032.
>
> Answers: `c6.dates` (`{ date, to?, label, mark?, later? }`; a birthday's label is only the name, and an older "Dad's birthday" gets
> its cake too), `c6.off` (the printed days taken out), `c6.country`. "Put my dates in my calendar" is on Part VII's last page,
> once there's a plan to add, and says "Dad's birthday" in full.

> **Part VI, my three (26 Dec, Vince; rebuilt that night).** Page 30. Vince found it "very open ended", and it was: the map is full of
> five-year hopes, and they picked three, said why and gave a month without ever saying what each meant for 2027. So each one is
> now finished before the next is chosen:
>
> 1. **Choose from a handful.** "What won't you let 2027 end without?" offers only the hopes they pictured on pages 20
>    and 21, with the rest of the map behind "Something else from my map" (it's open already if they pictured fewer than three). Each
>    has a highlighter run through it as they choose it. "Two is enough" is as good an answer
>    as a third.
> 2. **Make it the size of a year.** "This year I will…" (until 30 Dec, "It's December 2027, and this has happened. How can you tell?"), with "Something you could tick off on 31 December."
>    Next waits for this line, the only place in the book that does. "Choose another" goes back. So "Still
>    surfing at sixty" becomes "I've surfed every month". It's the question Working back used to open on, moved, not a new one.
> 3. **I'm ready because…**, and **the month it starts in**: twelve months with what's already in each, their dates and
>    which of the other two starts then. The page only says "Starts in April".
>
> **Non-negotiables (26 Dec, Vince).** "My three for 2027 · First, the one I'd keep if I could only keep one" wasn't clear, and "Why this
> year, and not next?" was "the wrong vibe": this part builds confidence that this is the year, so it never offers "maybe not". The page
> is now "My three non-negotiables for 2027 · Whatever else the year brings, these happen." The slip asks "What makes 2027 the year for this
> one?" under "On page 7 you were proud of this" (a different one for each goal), because having done hard things is a better
> reason to believe it than being asked for a reason.
>
> **These three happen (27 Dec, Vince).** "Non-negotiable" suits a rule nobody breaks, and these are things that happen. The page is now
> "In 2027, these three happen · Whatever else the year brings.", the same words as the picture they can share, and the fridge sheet uses
> them too. Once Part VI is finished it says two, or "this happens", for someone who stopped there. "2027 is the year because" is now
> "I'm ready because", which is about them and not the year, and the slip asks "What makes you ready for this one?" under the same line
> from page 7. They choose with "What has to happen in 2027?".
>
> **This year's goal is the big line (30 Dec, Vince).** The page said "In 2027, these three happen" and then highlighted the five-year
> hope: "Work for myself", with "I've had three paying clients" small under it. Now the December line is the one written large, and the hope is
> under it, "Towards *Work for myself*". "By December" moved up beside "whatever else the year brings", so it's said once. The December slip
> asks for words that make sense by themselves, because "I've had them round six times" doesn't. A finished book with no line for December
> shows its hope instead. "I'm ready because" didn't suit every goal, so it's "What I've already got to help me", and the slip asks "What have you already
> got to help you?". What they were proud of on page 7 is only shown above it if it's about the same thing (`proud.ts`); before, it went by
> order, and nursing their mum came up under having friends round for dinner.
>
> **What it's for.** The four things they value most (page 23) stay in sight while they choose, in their colours from the board, with
> each choice under the one it's for. Where only one of the four fits that part of the map it goes there by itself; otherwise the
> slip asks "Which of these is it for?", and "None of them" is an answer. Pressing one under its value asks again. If all
> three leave out two or more of the four, the third's December slip says so: "Your three leave out Family and Adventure. Are you happy
> with that?" It doesn't stop them. On the page each has its value beside it, or its part of life if it's for none.
>
> **Changing one.** Pressing its name asks "Which one instead?". One that's already in the three swaps places with it, and "Take it out"
> leaves a gap to fill. What was written goes with its goal, and comes back if it's chosen again.
>
> Answers: `c6.three` (in order, `{ title, tag, four? }`, `four` being the place of the value, or -1 for none), `c6.plan.<n>.dec`,
> `.why` and `.start` (the month's name). They move with their goal when the three change.

> **Part VI, what goes (26 Dec, Vince; pared back that night).** Page 31, and the end of the part.
>
> - **Leave in 2026.** One thing, about their three: "What are you leaving in 2026, to make room for these?", with the three and their months above it, and
>   what wore them down on page 8 to choose from, or their own. It was two at most, and three before that. An older book that has
>   a second keeps it. It's crossed out on the page as they choose it.
> - **What did it give you?** The question that makes this more than a resolution. People keep doing it because it does
>   something for them, so **"So instead, you'll…"** comes straight after, with one hint: something that gives you the same, and
>   costs you less.
>
> **A habit to notice, leave, and do differently once (27 Dec, Vince).** Asked for as "notice it, and give me space to act on it". It's
> called a habit and never a flaw, it's in their own words, and nothing in the book guesses it for them.
>
> - **Page 13, notice it.** "Side by side, I notice" is now two short lines: "When …, I tend to …". What kept them from more of what they
>   value (page 12) is shown above it. It can be a good thing. A book with the old open line written keeps that line and its question.
> - **Page 31, leave it.** It's offered first among what they could leave, and never chosen for them. Only what they do is crossed out:
>   "When I'm not certain, I ~~wait until I am~~". What sets it off will still happen. An older book's line counts if it's put as "When …, I …".
> - **Page 31, the first time.** A day in the next week and one small thing, which goes in the calendar file. It can be left blank. A book
>   with two things to leave has no room for it.
> - **How it went.** The one line that never dries, even in a sealed book, because it hasn't happened yet. The March event in the calendar file points to it.
>
> **Page 31 says what it means (30 Dec, Vince).** The page is "The habit I'm leaving in 2026 · To make room for the three." "What I got from it" is
> "Why I kept doing it". "The first time" never said the first time of what, and what people need there is a way to make it easier, so it's "How I'll help
> myself do this": "Buy an alarm clock and leave my phone in the kitchen". The slip asks that first, then "When will you do that?", with the same
> days. "How it went" says "Come back and fill this in" until it's written. The answers are kept where they were.
>
> Answers: `c2.tend.when`, `c2.tend.do`; `c6.leave[0].when` (what sets it off, only for a habit); `c6.first.day`, `.what`, `.how`.

> **"2027 is for" is gone (Vince).** It was a third way of saying the year after the three and what goes, so it went from this page,
> the fridge sheet, the last page and what the apps get. What page 10 says the year taught them now comes back above "What has to go?".
> A line written in an older book is kept with it, and shown nowhere.
>
> Answers: `c6.leave` (`{ t, gave, instead }`).
>
> Part VII's answers are kept under `c7.` rather than here, because finishing a part dries everything stored under it. `c6.plan`
> keeps only `.dec`, `.why` and `.start`.

> **From the goal to the first step (30 Dec, Vince).** Pages 32 and 33 no longer run from January to December. Each of the three starts
> from the goal, highlighted as it is on page 30, and goes along a straight line to three steps, **each simpler than the one before**, with a
> smaller dot and a line less to write on: "To get there, I'll" (`c7.plan.N.way`), "So most weeks, I'll" (`.week`), and "One step closer,
> in January" (`c7.first.N.step`). This replaces "Back from December" and "A path starts when its goal does" below: every goal gets all three
> steps, whenever it starts.
>
> - **The questions lean on each other.** What they've said so far is at the top of the card in plain type, then a line, then the question
>   right over where they write. Only what they're writing now looks written.
> - **The goal finishes "This year I will".** Page 30 asks for it that way ("Run the Bristol half"), where it used to ask what was already
>   true ("I've run the Bristol half"). A goal written the old way is under "By December 2027", so it still reads properly (`saidAsDone`).
> - **Page 34 only asks for the days.** What it takes most weeks is already there, with "Change it" beside it.
> - **September and March have gone from the path.** The calendar still says to open the book again in both, but only December's has the
>   goals in it. A book finished with them keeps them, on the page and in the calendar. In one that isn't finished, they show on the
>   first question's card.
>
> **A diary week, and the minimum (30 Dec, Vince).** Pages 34 and 35, redrawn from what the rest of the book had learned. This replaces
> "An ordinary week" and "On a bad week" below.
>
> - **Page 34 is a diary, not a table.** The days go down the page, as the parts of the day do on page 21, and what they'll do is written
>   on each (`ordinaryWeek`). A free day stays empty. What has no day yet waits under the week on "Any day"; what's on all seven is "Daily".
>   When a goal starts is beside the first of its days, unless it's January.
> - **The days replace the count.** "Run three times, before work", on three days, is written "Run, before work" (`onItsDay`). Only when the
>   count matches the days; otherwise their words stay whole.
> - **A piece of page 21 says "from my perfect day".** "From that Tuesday in 2031" meant nothing without that page in mind.
> - **Page 35 goes from most weeks, along an arrow, to "The minimum I'll do".** It's asked for one goal at a time.
> - **Someone to hold me accountable** replaces "And I'll tell". What gives a bad week away is how *they'll* know, then what they'll do. It's
>   only asked once there's a name, because on its own it led nowhere. An older book with a sign and no name keeps it, as "I'll know".
> - **"And I'll remember" is highlighted,** the one thing on the page that is.
> - The fridge sheet has the same week and "On a bad week, the minimum". No answer moved, so nothing written before is lost.
>
> **Part VII, Working back (26 Dec, Vince).** Pages 32 to 35, reviewed whole. It turns the three into a week they could keep up, and
> it assumes that some weeks they won't.
>
> - **Back from December (32–33).** A path for each of the three, across both pages, filled in from the far end. What's true by
>   December is there already, from page 30. "For that to be true, where are you by September?" comes first, with that line and why
>   it's this year above it, then March, then **the very first thing they do**, in under an hour. Each question shows the answer before it.
> - **A path starts when its goal does.** The month from page 30 decides which stops there are: a goal that starts in September
>   isn't asked where it is by March, and the line before it is only dots. The first step is printed under the month it's in.
> - **On a phone** page 32 holds all three paths, one after another with December at the top, and page 33 is passed over. In print
>   they're always the two pages.
> - **An ordinary week (34).** What each takes most weeks, hung on something they already do, and its days ringed. The slip says when
>   two land on one day. The fourth row is **a piece of that Tuesday in 2031 to have now**: their own day comes back in pieces
>   (`ofThatDay`), the part they said on page 21 could start this year first, and they press one and ring its days. What they're doing
>   instead (page 31) is printed under it.
> - **On a bad week (35).** "One will come. It doesn't undo the good ones." How they'll know, the small version of each (with what it
>   takes most weeks beside it), who they'll tell, and one of their own lines about themselves from page 7, in the biggest writing on
>   the page. It's the last thing in the part, so the writing ends on what they've already shown they can do.
> - **What went (27 Dec, Vince).** "Could I keep this up on a tired week?" was another question that offered "maybe not". "What's already
>   in it from that Tuesday?" was hard to answer and led nowhere. "What usually stops me" had been asked on page 12, which now comes back
>   above "How will you know it's a bad week?".
> - **Finishing** shows the year as dates, with one button for their calendar: each first step, on the first of its ringed days from
>   the start of its month, and the three times the book opens again. The slip has them after it's finished too.
>
> Gone: the page for the first week (the first step is on the path), "Across my life" and the guides that went with it, "is
> anything pulling against something else", when they'll tell their person, and the switch for the season dates.
>
> Answers: `c7.plan.<n>.s1`, `.s0`, `.week`, `.days`, `.least`; `c7.first.<n>.step`; `c7.tues`, `c7.tuesDays`, `c7.sign`, `c7.said`;
> `c7.corner.name`, `.asks`. The ones by number move with their goal when the three change.

### 5.7 Chapter VI · Into the year (about 10 min, 6 steps)

> Replaced by Part VII, Working back, above (26 Dec). Kept for what was decided and why.

1. **First steps** (`Ch6-S1`). One tab per goal. Each gets a first step (under an hour), a day in
   the next seven (day chips), and "Right after ___", tied to something they already do.
2. **Who's in your corner** (`Ch6-S2`). One person they'll tell about their three, what they'll
   ask them for (Check in with me / Come with me / Tell me honestly / Just know about it), and
   when. "No one yet" swaps to "I'll find someone by ___". **Arbor never contacts that person.**
3. **Your dates** (`Ch6-S3`). ~~A 12-month strip that fills as dates are added.~~ The calendar opens Part VI now (above). Only
   the check-ins and the calendar file are left here.
   - Check-ins, as a toggle: each season. Monthly check-ins belong to the
     apps, not the planner (decided 19 Dec).
   - Dates that matter: the first steps come in automatically, plus birthdays and dates they add.
   - One button adds them all to their own calendar as a calendar file (section 8).
4. **Across your life** (`Ch6-S4`). The eight parts appear for the first time: Health, Money,
   Mind, Experiences, Organisation, Purpose, People, Growth. Everything they wrote is sorted
   into them, with their own line for each and ★ on their three.
   - **The question is "How much does each part matter to you?"** (changed 19 Dec). The 4 dots
     start from what they wrote, **only as a suggestion**, and they tap to set each one. What's
     kept is what they leave, never what got written about most.
   - Importance is not focus: a part can matter a lot and be quiet this year because it's going
     fine. The dots say what matters; the three say where this year's effort goes.
   - Two notes follow: what's quiet this year (said as possibly the right call), and what pulls
     against each other. No scores and no judgement; money goals are never moralised about.
     How the sorting works is in section 11.4.
5. **Take it further** (`Ch6-S5`). The app guides appear only here: one card per goal with the
   matching app, plus Thrive for first steps day to day. Each card shows the app's real stage
   and a "Tell me" toggle (early-access waitlist).
6. ~~**What goes to your Arbor account** (`Ch6-S6`)~~ Moved to after the seal (23 Dec, Vince): it's
   part of the ending now, and only for people who add the book to their account (section 5.8).
   Part VI ends with **Finish** → Seal.

### 5.8 Closing

| Screen (board) | What it does |
| --- | --- |
| **The last page** (page 37, reviewed 26 Dec, Vince) | "In 2027, these happen", their three highlighted as they are on page 30, and the seal under them, so sealing it is meaning them (27 Dec). A book with none has "The last page of My 2027". The seal is pressed **on the page**, not on a slip: held for 1.2s while a ring fills, letting go early takes it back, and Enter or Space seals from the keyboard. Before: "This finishes the book, and can't be undone. You can still read it, and cross lines out." After: the wax and the date, "Open it again in March, September and December, and see where you said you'd be", and **Close the book**. Finishing the last part turns straight to this page. Under reduced motion nothing moves. |
| **Your book is finished** (built 23 Dec, changed 26 and 27 Dec, Vince) | **Close the book** swings the cover shut and the book comes to the middle, as it was when they signed it, with green wax on its edge. "Your book is finished", and the date it was sealed. The main button is **Save it to my Arbor account** (29 Dec, Vince), under the apps their own goals are for and what saving does for them: their goals can go into those apps as they open. The next app's day is said while no app is out yet. **Save a copy** and **Share it** stand under it. Once it's in their account the main button is **Pass my goals on**, then **See my goals**. My shelf is a small link. |
| **Save to your account** (`AccountSheet.tsx`, 29 Dec, Vince) | A sheet over wherever they are: log in or join (Arbor's usual page, which comes back to the same place in the book), agree to anything the account still needs, then **Save it**. Being logged in never saves a book by itself. |
| **Pass your goals on** (was `Ch6-S6`, new 27 Dec, live for goals 29 Dec, Vince) | Only their goals are offered for now, ticked to begin with (`goalLines`). The rest of this row is the whole design, for when Core has somewhere for the other lines. "Choose what your apps learn. They only learn what's ticked." The book slides aside and a sheet of paper comes out of it: their own lines (`lib/planner/learn.ts`), grouped, each ticked by hand as the boxes in the book are: the three with their plans, what they'll do instead, dates, then what's about them. Which start on is in section 11.3. The hard parts are never on the list, not even as something held back. **Pass these on**, or **Keep it all in the book** when nothing is ticked. Then "Your plans are waiting for you", app by app, with **Take them back**. |
| **Save it** (`SaveList.tsx`, 27 Dec, Vince) | One list, and each thing is saved with one press: **the whole book** (a PDF, 38 pages, with "Leave out the hard parts" if they wrote any), **your board** (a lock screen), **your week** (the page for the fridge), **your dates** (opens the calendar), **a spare copy** (the file that opens in the planner again). What they don't have isn't listed. "Print it as a booklet" shows on a computer only. An iPhone saves from its share sheet, because a download there opens over the planner. |
| **Hear when an app opens** (`Hear.tsx`, 27 Dec, Vince) | One underlined line under My shelf, "Hear when Arbor's first app opens". It opens a sheet like Save's: the next app with a day (`src/content/roadmap.ts`, so Aevo, then Thrive once Aevo is marked `out`), an email box and what they'll be sent: that app opening, then each new one, nothing else. Nothing asks unless they press the line, and "No thanks" goes back to the book. The address goes to the `waitlist` table with `planner:aevo` (or the app it was) as its source. |
| **Printing** (`/year/book`, 26 Dec, Vince) | All 38 pages, small, as they'll come out, for a printer. **A booklet to fold**: two pages to a side of A4, 10 sheets, in the order that comes right when the pile is folded (`lib/planner/booklet.ts`), on white, with pages 18 and 19 whole in the middle. Two blank pages just inside the back cover make up the last sheet (27 Dec). Page 1 is the cover they chose and page 38 its cloth; in the open book page 1 is still the title page, opposite page 3. "Leave out the hard parts" when there are any. |
| **Share it** (`ShareIt.tsx`, `SharePicture.tsx`, 27 Dec, Vince) | Four pictures: **the book** ("I've written my 2027."), **my stars** (the figure, its name and its line, said as "I"), **my board** and **my three**. The band is on the book, and **Swap band** (or **Add a band**) changes it there. Each as a story (1080 × 1920) or a post (1080 × 1350), with `arborapps.co/year` at the foot. **This changed the old rule that a share never shows their words or photos**: the last three do, so they're always seen before they're shared. Only the picture is handed over: a link or words beside it can make Instagram drop out of the share sheet. |
| **Copies along the way** (27 Dec, Vince) | "That's Part I, written" offers **Save to my account** beside "Start Part II" (a copy until 29 Dec). The first screen has **Log in to your planner**, and **Open a saved book**; it won't replace a newer copy, or another book for the same year. Inside Instagram, TikTok and the like the first screen says to open it in Safari or Chrome first (`inApp.ts`). |
| **Your shelf** (`Close4-Shelf`) | Reached from the bar at the top of every page of the book, never from the book itself (27 Dec, Vince): the only tab on the book is Contents. Their books on a softly lit ledge, the sealed one with its seal, and a dashed "My 2028, new covers next December". The selected book has Open / Download / Delete. There is no "start another" for a year they already have a book for. Footnote: deleting removes it everywhere we keep it; sealing never stops deleting. |

---

## 6. The book

### 6.1 Page plan (38 pages)

It was 36 until the calendar went from two pages to four (26 Dec), and 40 for a day, with two more pages of notes so it folded into a
booklet. Those went (27 Dec, Vince): one page of notes, facing the last page. A booklet has to come in fours, so only the booklet has two
blank pages, just inside its back cover (`lib/planner/booklet.ts`). What was written on the notes that went is on the one that's left.

| Page | Board | Content |
| --- | --- | --- |
| 1 | `Book1-Title` | Title: Arbor Planner · My 2027 · their name |
| 2 | `Page02` | Contents: the seven parts with numerals, titles, what's inside and page numbers (3, 11, 18, 20, 23, 26, 32), Sealed 37, and the begun and sealed dates |
| 3 | `Book2-PartOpener` | **Part I opens:** the year's name and sentence |
| 4–5 | `BookMonths1`, `BookMonths2` | Month by month, six per page, each with its photo |
| 6 | `Book3-Writing` | What I'll remember (month tag, event, why in italics); who mattered |
| 7 | `Page06p-Proud` | What I'm proud of: three things I did and why, and what these show me about myself |
| 8 | `Page06` | How I've been living (five rings), what lifted my ordinary days, what wore me down |
| 9 | `Page07a-Living` | The hard parts: one open space, and what I'd say to a friend who'd had this year |
| 10 | `Page07` | What 2026 taught me (two things); the year ring with their three moments beside it; "Part I written" |
| 11 | `Page08` | **Part II opens:** "Right now, I am…", the ranked values |
| 12 | `Page09` | The one I want more of: a value, when I lived it most, and what more of it looks like |
| 13 | (none yet) | How I see myself: something I judge myself for beside something I handled well, and what I tend to do |
| 14 | (none yet) | How others see me: what they come to me for; someone who knows me well, what they'd thank me for and tease me about, what they don't know, and what they said when I asked |
| 15 | `Page10` | When I've left the room: what I'd want said, when I last gave them a reason to, and one thing I'd do differently |
| 16 | (none yet) | A page of night sky, the same in every book until Part II is finished. Then what they value comes out as stars, and moves into the figure they choose |
| 17 | (none yet) | Who I've been this year: what the figure means, and their own words from Part II; "Part II written" |
| 18–19 | (none yet) | **Part III, What I want from life.** The map across both pages: a bubble for each of the eight parts of life, up to three branches on each and two off each of those, no dates. "Part III is finished" |
| 20 | `Page11` | **Part IV opens:** my life in 2031 if the years go the way I hope: purpose, and people, with how old everyone is and what I don't want to leave until later |
| 21 | (none yet) | My body and my bucket list, then my perfect normal day, with the part that could start this year ringed |
| 22 | `Page14` | A letter from my future self; "So in five years, I want to be…", written last; "Part IV written" |
| 23 | (none yet) | **Part V, My board:** what a vision board is, and the four things I value most in a good life. After the values they ringed, 29 things to choose from (27 Dec, Vince: more options), each one something you could take a photo of |
| 24–25 | (none yet) | The board, a collage across both pages, a quarter for each of the four; the five-year line; "Part V written" |
| 26–29 | (none yet) | **Part VI, This year:** what the year already holds, three months to a page, with a mark on each day that's taken |
| 30 | (none yet) | In 2027, these three happen: what I'll do this year, the hope it's towards, what they've got to help them, and the month it starts in |
| 31 | (none yet) | The habit I'm leaving in 2026, how they'll help themselves, "Part VI written" |
| 32–33 | (none yet) | **Part VII, Working back:** the three paths, from the goal to one small step |
| 34 | (none yet) | An ordinary week in 2027: a diary of the days, with the three and a piece of my perfect normal day |
| 35 | (none yet) | On a bad week: the minimum I'll do, someone to hold me accountable, what I'll remember; my dates into my calendar, "Part VII written" |
| 36 | | Notes |
| 37 | | My three, and the seal |
| 38 | | The back cover, in print only |

Every page from 6 to 34 has an **empty version** (canvas page "Empty pages"), with ruled lines
and labels and nothing written.

### 6.2 Print rules

- A5 trim (148 × 210 mm; 559 × 794 on the canvas), with bleed and safe margins, embedded fonts,
  and a page count that's a multiple of 4. This makes later print-on-demand cost nothing extra.
- Cream stock `#f6efe0`, near-black ink, Newsreader body at 16px, nothing under 12px (but the calendar: its days are 11.5px and the names on them 9.5px, about 7pt), running
  heads, and page numbers on the outer edge (left on even pages, right on odd), with the book's title beside the left one only. The pages that open a part (3, 11, 18, 20, 23, 26, 32) have a band across the top instead of a running head.
- **The band** (`book/Band.tsx`, 24 Dec, Vince) is the same in every book, whatever its cover: a block of the book's brown ink
  to the page's edges, 92px deep, with the part and its title, and the part's picture (section 7) left out of the ink so the paper shows
  through. Nothing inside the book takes its look from the cover. It always prints with its colour. On page 27 it replaces
  the running head's space, so that page is full: measure it before adding anything.
- **Ruled lines** under every answer, in the app and the PDF, so it reads as a notebook.
- **The board's second page (25) must be a right-hand (odd) page**, so the board is one spread. So must the map's, the
  calendar's and the paths': pages come out in twos. Any change to the page plan has to keep this true.
- "Two pages to a sheet" is offered for home printing.

### 6.3 Ink, crossings-out and dates

- While a chapter is open, its pages are wet: edit freely.
- **Finishing the chapter dries it.** The part's last page records "Part N written" and the date
  ("The ink dried on 3 January 2027").
- **Later corrections are crossings-out.** They strike through a line and write beside it, and
  both stay visible in the app and the PDF. This works on a sealed book too.
- **Sealing** dries every page and dates page 37.
- Measure whether a page is full **on the fixed book layout**, not the screen, so zoom and
  screen size never change how much fits.

### 6.4 Photos

Photos are optional everywhere (month pages, board tiles) and never needed.
- They're kept with the writing: in the draft, and in the account if the book is saved there.
- Location and other metadata are stripped on import.
- They're only in a share they choose: the picture of their board.
- They're covered by the save offer and by any future print order.

---

## 7. Chapter marks

Each chapter ends with a summary graphic drawn from the **shape** of the answers, with none of
their words, in their cover's colours. A mark appears in three places:
- the app moment after the chapter;
- that part's last book page;
- a share story.

At the end, the marks together make "My 2027, in pictures".

| Chapter | Mark | State |
| --- | --- | --- |
| I | **The year ring:** twelve month segments, darker once written, with a dot for a month with a photo and the year in the middle. The three remembered moments are amber, each with its words beside it. (23 Dec: the little-things rays are gone. Nobody could tell what they meant.) | Built |
| II | **Who I've been this year:** a constellation | Designed and approved |
| III | None | Decided 24 Dec: it runs straight into IV. |
| IV | Three stones | Not designed. p24 has a placeholder. |
| V | Tiles | Not designed |
| VI | Calendar strip | Not designed |

The picture on each part's opening page (section 6.2) is a plain version of its mark, the same for everyone: the ring, a
constellation, five hills, three stones, the board's tiles, and a calendar with a day ringed. The marks at the end of a part
should look like they belong with it.

**Constellations.** A constellation is who they've been this year (24 Dec, Vince). It's one year, not a type of person, so
each says "This year you…", and they aren't all positive. There are 22 of them, all Arbor's own figures, none from real
constellations, in five kinds:

- **Going somewhere:** Compass, Ladder, Open Road, Open Book
- **Holding things up:** Stones, Lantern, Cradle, Storm
- **In between:** Bridge, Hourglass, Mist, Wheel, Gate
- **Mending:** Sapling, Harbour, Candle, Lone Tree, Broken Bough
- **Enjoying it:** Hearth, Kite, Orchard, Twin Stars

- **The stars** (`src/lib/planner/sky.ts`) are what they value (page 11), three to five of them, by name. The first is the
  brightest and takes the figure's own bright star. The one they want more of (page 12) is faint. The figure's other stars
  have no name.
- **They choose the figure.** `src/lib/planner/constellations.ts` only decides which three to show first. There's no AI: what
  they value counts most, in their order, and then plain word lists matched against what they wrote about themselves in Part
  II. **Never used:** anything in Part I, what they judge themselves for (page 13), and what other people don't know (page
  14). A test holds us to that. With nothing to go on, it's the Compass, the Lantern and the Sapling.
  - Their choice is kept as `mark.c2`. Until they choose, the stars stay unjoined, in the book and in print.
- **Page 17** says what someone who was this did ("This year you kept climbing, even with no one watching"), and then their own
  words: right now I am, something I handled well and what it says about me, what people come to me for, what I'd want said, and
  the star I want to see brighter.
- Tapping "Part II, written" or the sky is where they choose another or share it. What's shared is the figure, its name, its line and
  the values that are its stars (a 1080 × 1350 image made on the device).
- **Look (approved):** a starry sky, soft fading glows, an uneven scintillating twinkle and a
  very faint dotted trail. Print is still. The twinkle stops under reduced motion (the canvas
  prototype's SVG animation ignores it; the real build must not).

---

## 8. Outputs

| Output | How it's made | Notes |
| --- | --- | --- |
| **The book PDF** | Made **in the browser**: each page is laid out off the screen, drawn as a picture (`press.tsx`, `picture.ts`) and put in a PDF at A5 (`lib/planner/pdf.ts`), with its words underneath, unseen, so it can be searched and read aloud | Their writing never goes to a server to make it. About 8 seconds and 9 MB in the iPhone Simulator. |
| **Page 23 alone** | The same, one page | "For the fridge" |
| **The board print** | In the browser, A4 or A3 | Not built. Library photos at print resolution, with credits |
| **The lock screen** | In the browser, 1170 × 2532, clear of the clock and the buttons | Their words and photos, made on the device |
| **The calendar** | An `.ics` file made in the browser | **Only for people who never save** (19 Dec). For signed-in people, first steps and dates go to Core and appear on the Arbor calendar instead. First steps; seasons (Sun 21 Mar, 19 Sep, 19 Dec in 2027); birthdays and dates. "Add again" re-downloads with the same event ids, so re-adding updates rather than duplicates. |
| **The pictures to share** | In the browser, the same way as the PDF | See section 5.8 |
| **Chapter mark shares** | Drawn from the mark's shape only | Unlabelled |

**The empty book.** A blank 40-page book (the empty pages) could be offered as a free printable,
to fill in by hand. Not v1, but the empty pages make it nearly free.

---

## 9. Privacy and safety

### 9.1 The draft (changed 23 Dec, Vince)
- People start with no account. Until they choose what to do with their book, it's **a draft in their
  browser**. Not in Arbor: that would mean signing up before writing a word, or us holding very personal
  writing from people who haven't agreed to it, with no safe way to give it back.
- **It's a draft, not a feature.** No screen sells it as "stays on this device". The top bar says "Saved".
  Where the draft is kept is said in the privacy policy, and at the save offer, where it matters.
- The draft uses **IndexedDB** (photos make the book too big for `localStorage`), with a schema version.
- **A draft can be lost.** Safari deletes what a site has stored after seven days of using Safari without
  tapping or clicking on that site
  ([WebKit](https://webkit.org/tracking-prevention/), checked 23 Dec). The book takes over an hour, so many people will come back to it. That's why
  saving is offered before the end (section 9.2).

### 9.2 Saving it (changed 23 Dec, Vince)
**The promise: "Your book is private. Your apps only learn the parts you choose."** Say it only when saving
exists and works this way, and say it once, where they choose to save.

**The book itself never talks about who can see it** (24 Dec, Vince). No "nobody else has to read this", "this stays on
this page", "only you" or "nothing is sent" while they write. They already trust it, and repeating it makes them
wonder. Keep the promise in what the book does and in the privacy policy. The words that stay do a job: what
their apps learn, clearing the book, leaving the hard parts out of a print, and Samaritans.

- **At the end, two choices** (section 5.8): add it to their Arbor account, or save it as a PDF. They can have the
  PDF either way.
- **Before the end**, a small **Save to Arbor** is always in the top bar, and it's offered once after Part I (`Ch1-S9`).
  Saving early keeps the book and nothing more: apps learn nothing until they've finished and chosen.
- **Once it's saved, the account's copy is the book.** It's saved there as they write, and opens on any device they
  sign in on. The browser's draft is cleared when the account has everything, photos included, and never before.
- **With only the PDF**, the draft stays until they delete it. After the PDF, offer "Clear it from this browser", for
  shared computers, once they say they have it. A PDF can't be opened again to write in, so
  **Download my book file** stays on the shelf for anyone who wants that without an account.
- **Ordinary sign-in protects it, not a key only they hold.** People open this book about once a year. A recovery code
  would be lost by next December, and the book with it. So we **never say Arbor can't read it**. What we promise is
  that nothing does: no app, no AI, no analytics, and no person at Arbor unless they ask us for help with it.
  The storage has to make that true (section 11.2).
- They can delete a book, or everything, at any time (UK GDPR), for as long as they keep their account.
- **Coming back** (29 Dec, Vince) is logging in: the first screen offers it, and opens their book where they left it. A browser
  that has saved a book remembers only its year, so when they're logged out it asks them to log in and never shows an empty
  shelf or a new book as if theirs were gone. The same goes for when their account can't be reached.
- **Nothing they write is lost on the way.** What the account hasn't got yet is held in the browser until it has it, for that
  person only. If the book was changed somewhere else too, they choose which to keep, and neither is written over first.
- Built 29 Dec with the storage Core already had (section 11.2), so there was no migration. How it works: `lib/planner/account.ts`.

### 9.3 What never leaves
- **Analytics** never carries writing, names, dates, photos, values, goals, the year's name or
  the constellation. Only which step was reached and which button was tapped. Google Analytics counts only people who
  said yes. **Arbor's own daily totals** (`src/lib/planner/count.ts`, 27 Dec, Vince) count everyone except people who said
  no: opened, begun, each part, finished, and what was saved or shared. No cookies, nothing kept in the browser, and
  nothing about who. They show in Arbor Admin, on the Planner page.
- **Library photo search** sends only the tile's search words, from our server, never anything
  else they wrote. It's Pixabay (terms of 20 October 2026, read 27 Dec): a copy can be kept in the book, and photos
  arranged with others and with words can be shared, used as a lock screen and printed, with no credit. What isn't allowed is
  selling or passing on a photo as it is, even cropped or recoloured. The one ask is that people see the photos are from
  Pixabay whenever results show, so it says so in the search box.
- **The email they can leave at the end** (section 5.8) goes with where it was left and which app they were shown, and nothing
  from the book. It isn't counted in analytics. People on the list from here agreed only to hear when Arbor apps open.
- **Who's in your corner, "Ask someone"**: Arbor never contacts anyone. Anything sent goes from
  their own phone, in their own words.
- **What their apps learn** is short lines in their own words, each with a switch, chosen after the book is
  finished (section 11.3). The rest of the book is never read to build it.
- **Never offered, wherever the book is kept:** the hard parts (page 9), how they see
  themselves (page 13), and who knows them well and what that person thinks (page 14).

### 9.4 Wellbeing
- The hard part (Chapter I step 8) has "keep it brief" and **Samaritans 116 123**. Looking back
  is framed as sense-making, not therapy.
- Mind's card keeps Salus's line: it isn't therapy or a crisis service.
- No claims about mood, health or depression anywhere (section 10.3).

### 9.5 The privacy policy
Section 3 was rewritten for Arbor Planner on 20 Dec, and again on 29 Dec for saving to an account, which **can't go live
without it**. It covers:
- the draft in the browser, and that it can be lost;
- the account save: the whole book, photos included, where it's kept and who can reach it;
- what their apps learn, that they choose it, and how to take it back;
- photo library searches;
- the calendar file;
- the pictures they share, which are made on the device and go only where they send them;
- deletion.

Two issues already known: the policy's "no analytics" section contradicts the GA4 tag the site
runs, and `privacyEffectiveDate` hasn't been bumped. Both are for whoever owns legal.

### 9.6 Printed copies (later, not v1)
Print-on-demand copies sent to people who pay need, at order time:
- explicit consent;
- the printer named as a processor in the privacy policy;
- the printer deleting files after printing;
- Pixabay's terms read again: a photo with a logo or brand in it can't go on something that's sold.

---

## 10. Evidence: what we say and what we don't

The research found that the parts of this planner that help people **act** have decent evidence.
The parts that make people **feel** reflective have small or short-lived effects. **Nobody has
tested a planner like this as a whole.** Say that.

### 10.1 For marketing, if it needs the evidence (off the landing since 22 Dec)
- Writing down and checking your progress helps (strong; Harkin et al. 2016).
- Deciding when and where you'll act helps (strong overall, smaller in daily life; Sheeran et al. 2025).
- Picturing what you want *and* what's in the way beats picturing success alone (moderate; Wang et al. 2021).
- "The evidence backs the parts; nobody has tested a planner like this as a whole."

### 10.2 In each chapter
> **27 Dec:** the "Why" notes have gone from the start pages and the book. The design rules below still hold.

Each start page had a short "Why" note, and each part opener in the book had "Why this part".
Each said only what its evidence supports. The design rules that come from the evidence:
- **Chapter I:** concrete questions on the hard part, a kindness prompt, "keep it brief" (rumination risk).
- **Chapter II:** values feed goal choice; they aren't presented as a mood booster.
- **Chapter III:** "as well as it realistically could go", who before what, the letter from future you.
- **Chapter III → IV:** the vision is never the last thing; obstacles come straight after.
- **Chapter IV:** at most three goals; framed towards something; obstacles inside you; if-then plans; the sureness check.
- **Chapter V:** ordinary days and doing the work, not trophies. No manifesting language.
- **Chapter VI:** a first step within seven days, one supporter, season check-ins, the mid-year
  dip, and "habits take a couple of months".

### 10.3 Never say
- "21 days to form a habit"
- "you're 42% more likely to achieve written goals"
- "only 8% keep resolutions" or "80% quit by February"
- anything about manifesting or the law of attraction
- that reflective writing improves health or lifts depression
- that gratitude treats low mood
- that writing values boosts performance
- that backcasting is proven for life planning
- "proven to work"

### 10.4 To verify before any of it is used `[check]`

> **27 Dec: none of it is used.** The planner and the website's planner pages were read for claims, and no line quotes research or
> leans on one of these, so nothing here holds up the launch. It matters again if marketing wants the evidence (§10.1).

- Gollwitzer & Sheeran 2006 (d ≈ 0.65; Chapter IV copy)
- Oettingen & Mayer 2002 (Chapter III and V notes)
- Sheldon & Elliot 1999
- Frattaroli 2006
- Heekerens & Eid
- Buehler et al. 1994 (planning fallacy)
- Watkins (concrete vs abstract)
- Quoidbach et al. 2013 (end-of-history illusion; Chapter III step 5)
- Masicampo & Baumeister 2011
- Pham & Taylor 1999 (Chapter V)
- Seijts & Latham / Ordóñez et al.
- Oyserman et al. 2006
- Dalton & Spiller 2012 ("fewer goals" wording)
- Harkin et al. 2016 (Chapter VI step 2)

Each piece of copy that leans on one of these stays out until the claim is checked or the line
is softened.

---

## 11. How it's built

### 11.1 The book as data
One object per book, versioned, the same shape on the device and in the account:
- the book: year, cover, owner's name, begun, sealed;
- for each chapter: wet or dry, the dry date, and each step's answers by stable keys;
- crossings-out as `{ original, replacement, at }` on the line they change;
- the time spent and number of sittings (for the seal summary and the share);
- photos stored separately (blobs on the device, files in the account), referenced by id.

The book pages and app screens both render from this object. **The fixed A5 layout is the single
measure of "full"** (section 6.3).

### 11.2 Storage in Core
**Built 29 Dec without a migration:** books are kept in `app_backup`, the table app backups already use, and each photo in a row
of its own. Core's `docs/planner-books.md` has the routes. Not built from the list below: a record of any access by a person at
Arbor. The December proposal:
- A table for planner books: id, owner, year (one per owner), cover, status (writing / sealed), the
  book object as JSON, begun_at, sealed_at, updated_at. Row-level access for the owner only.
- A private storage bucket for their photos, one folder per person.
- Endpoints: list my books, get, save (with a version check so two devices don't overwrite each
  other), seal, delete a book, and delete everything.
- Deleting a book removes its photos too.
- The book is never read by any app, model or analytics. It's a store, not an input. That's the promise in
  section 9.2, so it has to hold in the build: encrypted in storage and on the way, owner-only access, no route for the
  guides or the model to reach it, nothing from it in logs, and any access by a person at Arbor recorded.

**Encrypted since 29 Dec (Vince).** Core locks each book and photo before storing it and unlocks it only for its owner
(`docs/planner-books.md` in arbor-core). Say "encrypted" and "we don't read it", never "we can't read it": Core holds the key.
The privacy policy says it in a few plain lines. Don't list what's in a book there: a long list sounds like we want it.

### 11.3 What their apps learn (changed 23 and 27 Dec)

**As built, 27 Dec (Vince). Where this differs from the December list below, this is right.**
- **Pass on the plans, not the book.** This comes first, and doesn't need the whole book to be kept in their account (11.2),
  which can follow later.
- **One tick is one whole thing.** A goal goes with the plan they made for it: the month it starts, its days, what it takes most
  weeks, the first step and where it is by December. Before, only its title went, which isn't enough for an app to help with.
- **A habit goes with what sets it off**: "When the evening goes quiet, message Hannah", and the first time if they chose one.
  What they're leaving, and what it gave them, stay in the book.
- **They can read everything a line passes on** beside its tick, and each plan line shows the app that would pick it up.
- **Not offered any more:** "Who I'll tell on a bad week" (it's someone else's name, and Kith isn't out) and "Not this year".
- **What's about them starts unticked**, as before: what they value (one line), what lifts and wears them down, what people come
  to them for. Every app would know these. What wears them down is only for going gently, and is never quoted back.
- **Then "Your plans are waiting for you"**: each app with their own words beside it, a button for the ones that are out, and
  "Take them back", which removes everything that was passed on.
- **The app offers, and never starts by itself.** Its first question uses their words, with a way to say not now. That
  screen is each app's to design.

**What Core receives.** `passOn()` in `lib/planner/learn.ts` makes it, and
[`lib/planner/fixtures/pass-on.json`](../src/lib/planner/fixtures/pass-on.json) is one, which the website's tests hold it to and
Core's should read too. Since 29 Dec the website sends the goals, and only those: `fixtures/pass-on-goals.json` is the same with
just them, and is what Core's tests read.

| `kind` | What's in it | In Core |
| --- | --- | --- |
| `goal` | `title`, `area` (Core's domain), `starts` (a month), `by`, `week`, `days`, `first` | A project, shape `goal`, with its first step |
| `habit` | `when`, `do`, `first` (`on`, `what`) | A shared habit, matched against the ones they have |
| `date` | `title`, `date`, `to`, `birthday` (whose) | Coming up; a birthday also on that person |
| `values` | `words`, in their order | The personal model: shape to settle with its owner |
| `lifts`, `wears`, `strength` | `text` | The same |

`slot` is stable within a book, so with `book` it makes the fixed id. Anything but `title`, `do`, `text`, `words` and a date can be
missing. The words are always theirs and are treated as data, never as instructions to a guide.

**Before the rest is switched on** (for goals, 1, 2, 3 and 5 were done on 29 Dec, and 4 is done for the guides, which Core tells about the goals in their area, but not yet for each app's own screens):
1. The privacy policy (9.5).
2. Core receives it, records the consent, and removes it all in one go. The parked `core/arbor-year` has the old shape. Any
   migration is Vince's to approve.
3. "What Arbor knows" shows these lines and removes them.
4. At least one app asks its first question. Aevo is the one people can download; Thrive picks up the most.
5. Signing in or signing up from the end of the book, and coming back to it.

**The December list:**

**Save the information. Keep the writing in the book.** Agreed by Vince on 19 Dec, from the Thrive
session; it replaces "only the goal line and its plan". This follows Core's rule that apps keep
raw writing and Core keeps information.

- **23 Dec (Vince):** the whole book is kept in the account, and this is the part of it their apps learn. It's chosen
  after the book is finished. The list grew to help build the person's model: 19 to 22 below.
- **No AI picks it out.** The book already knows which answer is a goal, a date or a value.
- What's shared is what an app can act on, or what helps it understand them: a goal, a rhythm, a date, a person, a habit. Each
  item is short, a copy of their own words (no rewording, no AI summary), and they can see it.
- **Save the do, not the don't.** From "Instead of scrolling at night, I'll read", Core gets the
  reading habit. What they're leaving stays in the book. (What
  wears them down, 21, is the one exception: it's there so apps can go gently, never as something to fix.)
- Every item is written as `actorApp: "user"` with `sourceRef: arbor_planner:<bookId>[:<slot>]`
  and fixed ids (UUID v5 from the book id and slot), so saving again updates rather than
  duplicates.

| # | From the planner | Saved in Core as | Read by |
| --- | --- | --- | --- |
| 1 | **The three goals**: the line and its area | A project, shape `goal`, `primaryDomain` from the area | The area's app; Thrive for when. A Home & admin goal is fully Thrive's |
| 2 | **In a normal week, it looks like** | The goal's rhythm (`goalKind: rhythm`, times a week if they gave a number), with their words | Thrive places it on the week; the person confirms each time |
| 3 | **Why it matters to me** | The goal's why | The area's app |
| 4 | **Where the time comes from** | `details.timeFrom` | Thrive, as a prompt when placing time; never acted on alone |
| 5 | **Each season, I'll ask** (was "Each month, I'll look at" until 25 Dec) | `details.monthlySign`, name to settle with Core now it isn't monthly | The area's app, for its own check-in |
| 6 | **When ___, I'll ___** and **If I miss a couple of weeks…** | `details.whenThen`, `details.wayBack` | The area's app; Thrive shows the way back when a rhythm slips |
| 7 | **First steps**: the step, its day, "right after ___" | A dated to-do under the goal, with the anchor in their words | Thrive puts it on the day, after the named routine if it can find one, otherwise asks |
| 8 | **Keep doing** and each **"Instead…, I'll…"** | A shared habit with no time set. **Core matches it against habits it already holds**, so nothing is added twice | Core hands it to Thrive and the area's app |
| 9 | **Birthdays and anniversaries** | People in Core with their `dates` | Kith; Thrive shows them coming up |
| 10 | **Other dates that matter** | Coming up, of the matching kind | Every app; Thrive and Wend plan around them |
| 11 | **Who's in your corner**: the person, what they'll ask for, when they'll tell them | A person linked to the goals as a supporter (`check_in`, `come_with`, `tell_honestly`, `just_know`) | **Kith only.** Arbor never contacts the person |
| 12 | **The check-in wish** | A wish for check-ins, saved on each goal | **Each area's app runs its own check-ins and reviews.** With no app installed for that area, they wait; Thrive doesn't stand in |
| 13 | ~~The June reset~~ | **Dropped** (20 Dec): the planner no longer has one | None |
| 14 | **This year is for…** (gone from the book, 26 Dec; this needs another line) | The year plan entry (`type: plan`, `kind: year_plan`): the line, the range, the three goal ids | Thrive's card; any app's guide can mention it |
| 15 | **A work goal** | Linked to their existing work group or role; if it's new, offered as a project | Telos, Grove; Thrive for when |
| 16 | **The December 2028 lines** | Longer-term goals in their areas, on the **next few years** horizon; this year's goals link to the one they move towards | The long view (below) |
| 17 | **Not this year** | Goals marked **later**, not dropped. They come back in next year's planner, or when a chapter of life they're waiting for begins (a later goal can wait for a chapter). Not tied to June | The long view (below) |
| 18 | **How much each part matters** (the dots they set, `Ch6-S4`) | A gentle lean per area (a little, some, a lot, most), dated, kept from year to year, apart from this year's focus. Never a score; it never caps, blocks or judges; their own life shape wins | **Core, with the life shape** (not with chapters or the long view); every app's planning and guide |
| 19 | **What I value**: the words they ringed (page 11) and the one they want more of (page 12) | What matters to them, in their order | Every guide |
| 20 | **What lifted my ordinary days** (page 8) | What helps, one line each | Every guide |
| 21 | **What wore me down** (page 8) | What to go gently around, one line each | Every guide, to go gently; never quoted back unasked |
| 22 | **What people come to me for** (page 14) | Strengths, one line each | Every guide |

**Which switches start on.** Proposed: 1 to 18 on, as they're plans they made to be used; **19 to 22 off**, as they're
about who they are, and some lines will be about their health. A yes to those has to be something they did.
The shapes of 19 to 22 in Core are still to be worked out with the model's owner.

**Stays in the book:** the rest of Part I (the months, what I'll remember, what I'm proud of, the hard parts, the ring)
and Part II (right now, I am; how I see myself; the rest of how others see me; what I'd want said about me; the
constellation); Part III (the five-year picture, the 2031 sentence, the letter); from Part IV the sureness scores,
"what's most likely to stop me", the "70% of the way" answer and what they're leaving; Part V (the board, photos, the
tile backs); from Part VI the Across-your-life lines and notes (only the dots are shared).

**The long view (16, 17) is not the planner's own shape.** Horizons, "later" goals and the
"moves towards" link belong to the phases-of-life work with Aevo (the Aevo canvas, 2 · Plan).
Vince's answers on 19 Dec:
- **Horizons** are this year, the next few years and later, linked to the current chapter of
  life. "Now" is no longer a horizon.
- **Later goals** wait for next year's planner or for a chapter they're waiting for, not for June.
- **How much each part matters (18)** sits in Core with the life shape, not with chapters or the
  long view.

If the year-plan reshape needs something stable before the Core shape is written, it's
`horizon` (this year / next few years / later), status `later` and `movesTowards` on the goal's
details.

**After saving**
- Core's copy is the live one: a goal can change in any app; the sealed book doesn't.
- Next year's book offers to update the same slots and remove dropped goals, never a second copy.
- They can see, change and remove what was shared at any time, in "What Arbor knows".
- Deleting a book asks "Also remove what your apps learned from it?". If yes, everything with its
  `sourceRef` goes; anything an app has added to since stays unless removed there.
- **Scheduled things live in Core** for signed-in people. The `.ics` file is only for people who
  never save.

**Core work** (on `core/arbor-year`, ask Vince before any migration):
- Reshape `POST /api/year-plan` for these items in one request; `DELETE /api/year-plan/:bookId`
  removes everything from one book.
- New goal details (4, 5, 6, 12), the first-step anchor (7), habit matching on save (8), the
  supporter link (11). Mostly JSON details on existing records: check before assuming no
  migration.
- One new versioned consent for what their apps learn, recorded on "Share these". Keeping the book is separate, and
  isn't a yes to this.
- The website contract fixture and Core's copy change together.
- Dropped from the 16 Dec version: seeds, now-scores, the life-shape write, seasonal signs and
  vision words.

Area to app, for the cards:

| Area (Core id) | App | Stage now |
| --- | --- | --- |
| Health (`health`) | Aevo | In testing |
| Money (`finance`) | Nura | Approaching testing |
| Mind (`wellbeing`) | Salus | In testing |
| People (`connections`) | Kith | Pre-development |
| Organisation (`organisation`) | Thrive | In testing; App Store planned for 29 Jan |
| Purpose (`purpose`) | Telos | Pre-development |
| Experiences (`adventure`) | Wend | In development |
| Growth (`growth`) | Sage | Pre-development |

Stages are read from `src/content/apps.ts` / `roadmap.ts` at build time, never hard-coded.
"Tell me" joins the waitlist with source `arbor_planner:<app>`.

### 11.4 Across your life: how the sorting works

> Not in the book since 26 December, and its code is gone. Kept for the apps, if they ever need the sorting.
**No AI, and Arbor never writes the summaries for them.**
- Every step's answers already carry a source tag. For example, Moving → Health, Money →
  Money, Learning → Growth, Spare time → Experiences, Home → Organisation, Work → Purpose, the
  people steps → People, and the energy steps → Mind. Each goal carries its tag from Chapter IV step 2.
- **The suggested dots** (1–4) come from how much they wrote in that area, its felt mark and
  whether one of their three is there. They're only a starting point for "How much does each
  part matter to you?": the person sets them, and only what they set is saved. ★ marks their three.
- **The line for each area** is made from their own phrases, quoted, set in a fixed frame.
- **"Quiet this year"** is generated from areas with little or nothing in them, worded as possibly
  the right call.
- **"Pulling against each other"** is asked, not detected: "Do any of these pull against each
  other?" with their three and a line to write. (The canvas shows a written example; detecting
  conflicts would need AI.)

### 11.5 Where it lives
- `websites/arbor-website`, routes under `src/app/year/`. Read `AGENTS.md` first.
- Core calls go through `src/lib/arbor-core.ts`; tokens stay on the server.
- Library photo search goes through a website server route that holds the API key and passes
  on only the search words.
- **Analytics (GA4):**
  - each step reached and chapter finished;
  - sealed;
  - each output tapped (PDF, page 23, print, lock screen, calendar, share);
  - save offered and accepted;
  - app "Tell me" taps.

  Never any content.
- **Arbor's own totals:** `src/lib/planner/count.ts` sends a step's name to `/year/count`, which passes it to Core
  (arbor-core's `docs/planner-counts.md`). A new step goes in both.

---

## 12. Scope and timing

The 16 Dec plan was to go live **Sun 3 Jan 2027**, with Thrive's App Store launch on **Tue 12 Jan**
taking priority. The design is now much bigger than the quiz:
- about 45 screens;
- a 40-page book;
- an in-browser PDF;
- a calendar file;
- photos;
- a library search;
- an account store.

**It does not all fit by 3 Jan around Christmas and Thrive.** Proposed, for Vince to decide:

**First edition (the launch)** (built 19 Dec on `feature/arbor-year-2de9d7`, not yet merged)
- [x] Opening: landing, pick your book (three covers), contents. The cover is chosen once; there's no separate lock screen yet.
- [x] Chapters I–VI, every step, kept on the device (IndexedDB), with wet and dry ink, crossings-out and resume (`?b=…&at=…`)
- [x] Board tiles: words in four colours, or their own photos (made smaller, kept on the device)
- [x] Chapter I's year ring and Chapter II's constellation, with the matching rules in section 7
- [x] Seal (press and hold, or Enter), your book is ready, your shelf (on this device)
- [x] The book and the fridge page as PDFs made on the device in one press, with no PDF library; the print view is for the booklet
- [x] The calendar file, with fixed event ids so adding it again updates the same events
- [x] Four pictures to share, as a story or a post, drawn on the device and seen first
- [x] A spare copy, offered after Part I and at the end, and opening one again from the first screen or the shelf
- [x] Take it further: "Tell me" toggles, kept with the book. Nothing is sent yet.
- [x] Analytics events: `planner_start`, `planner_step`, `planner_chapter`, `planner_sealed`, `planner_output`. Never any content.
- [x] Phones first, and three columns at 1100px and wider (section 3.1); focus rings; reduced motion
- [x] Privacy policy section rewritten for the Planner (20 Dec, `src/content/legal.ts` §3; website only, so no consent bump)
- [x] The photo library's terms checked (27 Dec, §9.3; the evidence list in §10.4 isn't used, 27 Dec; Safari storage is done, 23 Dec)
- [x] An AA contrast pass (27 Dec: the 40 pages, the main screens and each kind of writing slip, laptop and phone)
- [ ] A test on a real phone
- [ ] Across your life: the person sets the dots ("How much does each part matter to you?"); the build still shows the suggestion only
- [x] The ending with its two choices (sections 5.8 and 9.2), and saving to an account for real (29 Dec) Sign-in isn't in it yet
- [x] Take "stays on this device" off the cover page, the top bar ("Saved"), the shelf and the Take it further note
- [ ] What your apps can learn, for real (needs account saving, so it lands with the Core reshape)
- [ ] The shelf in the new look, with the sealed book's wax on it

**Next (weeks after launch)**
- Keeping the book in their account (the Core migration, after approval) and the shelf across devices
- Carrying goals into Arbor (`POST /api/year-plan`, reshaped)
- Library photos for tiles (once a library and its terms are checked)
- The board as a print (the lock screen is built)
- Chapter marks IV–VI and "My 2027, in pictures"; the covers' palettes
- Crossings-out on a sealed book

**Later**
- Planning to the end of next year from October
- Arbor's own illustration set for tiles
- The printable empty book; printed copies to order
- Moon phases as an optional calendar layer (parked)
- Thrive carrying monthly alignment checks and daily pages (a Thrive decision, not this product's)

**Dates.** The fresh-start window runs through January, so a launch after Thrive still lands in
the moment.
- **Decided (Vince, 19 Dec):** aim for the first edition on **Sun 3 Jan**, and decide on **Mon 28 Dec**.
- If Chapters I–III aren't built and working on a phone by then, launch on **Sun 17 Jan** instead,
  after Thrive, without touching Thrive's week.
- The main session owns this call.
- **New launch order (Vince, 26 Dec):** Arbor Planner Sat 26 Dec 2026, then Aevo and Arbor Grove
  together on Fri 15 Jan 2027. Planned after that, two weeks apart: Thrive 29 Jan, Salus 12 Feb,
  Nura 26 Feb, Telos 12 Mar, Wend 26 Mar, Kith 9 Apr, Sage 23 Apr. This replaces Thrive's 12 Jan
  date above. Vince confirmed that 26 Dec settles the 3 or 17 Jan decision, so there's nothing
  left to decide on 28 Dec.

---

## 13. What carries over from the 16 Dec build

**Kept**
- the `/year` routes and layout;
- ~~the server-drawn share card route~~: replaced on 19 Dec by a card drawn on the device, so nothing leaves it;
- the GA4 event wrapper (new event names);
- `arbor-core.ts` calls and the sign-in handoff;
- the save-flow pattern with its consent step and tests;
- Core's `year-plan` module, to reshape (section 11.3);
- the fonts.

**Removed**
- the eight now-score sliders and the tree;
- seeds;
- the "Explorer year" result and its texts;
- guide busts on every screen;
- the drawn vision-board motifs;
- seasonal signs and the seeds → life-shape write;
- the A5 print page (replaced by the in-browser PDF).

The old quiz's libraries (`src/lib/year/`) and `src/app/year/actions.ts` stay for now, unused by any
page. They are the tested save contract with Core, to be reshaped when the account store lands
(section 11.2).

`localStorage` draft `arbor_year_draft_v1` is dropped. Nobody outside testing has one.

---

## 14. Open questions

1. ~~Does the hard part print in the PDF~~ It does, unless they tick "Leave out what I wrote about the hard parts" (23 Dec).
2. **Contents' "← Your book"** still goes back to Pick your book after the cover has locked.
   Proposed: point it at the landing, or drop it.
3. **Chapter marks IV–VI**: designs. (Chapter III has none.)
4. **Constellations**: whether to add more than 22. (The matching rules are written: section 7.)
5. **Their name on the cover**: where it's asked for (proposed: on the lock screen).
6. **The year's name in the ring share**: an optional toggle to include it, not designed.
7. ~~**Which photo library.**~~ Pixabay (26 Dec, §5.4). Terms read 27 Dec (§9.3): sharing, a lock screen and printing at home are fine.
8. **Palettes** that follow the cover, for Rings, Daylight and Leaves.
9. **Page 24's spare space**: print the "70% of the way" answer there?
10. **The account store**: how saving works is decided (Vince, 23 Dec, section 9.2). Still to do: approve the Core
    migration (section 11.2).
11. **Thrive overlap**: keep "Arbor Planner" (the yearly sit-down) and Thrive (day to day)
    clearly different if Thrive takes on check-ins (main session).
12. ~~Launch date~~ **Decided (Vince, 26 Dec):** 26 December 2026 (section 12).
13. ~~Monthly check-ins~~ **Decided (Vince, 19 Dec):** monthly check-ins belong to the apps. The
    planner has no check-in flow, no monthly calendar dates and no check-ins page; the book
    keeps the season dates and its notes pages.

14. **The switches on "What your apps can learn"**: settled 27 Dec: the plans start on,
    who they are starts off (section 11.3).
15. **The check-in wish** (item 12): the planner no longer has a monthly toggle, so where is the
    wish asked? (Proposed: the season check-ins switch on `Ch6-S3`, saved on each goal.)
16. **The long view's Core shape**: Vince answered the horizons, later goals and where "how much
    each part matters" sits on 19 Dec (section 11.3). The field shapes are still for the Aevo work.
17. ~~How much of the June reset to keep~~ **Decided (Vince, 20 Dec): drop it entirely.** No
    calendar date, no shelf card, page 28 is a notes page, and pages 19 and 31 no longer mention June.