# Arbor Planner

A free, reflective year planner at **arborapps.co/year**. You sit down for about an hour,
in six chapters you can spread across sittings. You look back at the year behind you, see who
you are now, picture an ordinary day five years from now, and work back to what this year is
for. As you write, you fill a real book, **"My 2027"**: 32 A5 pages in your own words, which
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
- **The book, My 2027.** 32 A5 pages, as a PDF to keep or print. It's the hero of the product.
- **Page 19 on its own**, "This year is for…", for the fridge.
- **The board**, a 3×3 grid of ordinary days, as a book page, a print (A4/A3) and a phone lock screen.
- **Their dates in their own calendar:** first steps, the seasons, the June
  reset, and the birthdays and dates they added.
- **Optional:** their three goals carried into Arbor, and a "tell me" for the matching apps.
- **A share** that says they did it and shows none of their writing.

---

## 2. Principles

1. **Reflection first, life areas last.** The planner isn't built around the apps. The eight
   areas are a lens at the very end (Chapter VI, step 4), and the app guides appear only there.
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

- **Covers.** Each December brings a new set of covers, each genuinely different. The 2027 set
  is **Contour** (map lines on sage), **Tide**, **Marmalade**, **Meadow**, **Kiln** and **Weave**. Books share only
  their size, the label with the year, the pages inside and the seal. Covers are a yearly
  release, and a marketing moment ("the 2028 books are out"). Only Contour's full palette is
  designed so far; any colour that follows the cover (chapter marks, the year ring) needs one
  per cover.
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
| Under 760px | The phone screens. A top bar shows the chapter and "4 of 6". A "Your book · p21" button opens the page full screen. |
| 760–1100px | The same single column, with more room. The book still opens from the button. |
| 1100px and wider | Three columns. The chapter bar runs across the top. The rail of steps sits on the left, the step in the middle, and the live book page (at 0.8 scale) on the right, updating as they type. |

- **Keyboard.** ⌘↵ (Ctrl+↵) moves to the next step. The seal is press-and-hold, or Enter on
  the focused wax.
- **Rail.** Each step can be clicked. A sub-step ("Why they mattered") sits indented under its
  parent and shares its number.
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
- **The June reset** (last Sunday of June, 27 June in 2027) is the planned moment to look again
  at "Not this year". It's a check-in in the same book, never a new one.

---

## 5. The flow

The canvas pages are: Opening, one page per chapter, Closing, and Empty pages. Each chapter
page has its app screens on top, the **not answered** version of each screen below that (what
someone sees on arrival), and the book pages that chapter writes underneath.

**Every chapter** opens with a start page: "Chapter N", a large title, a headline-only
"You'll leave with" card, the short "Why" note, and Begin. Each chapter writes one part of the
book, and they watch it take shape. A chapter's closing line opens its part of the book.
Finishing a chapter dries its ink.

**Resuming.** Everything is kept as they go, so a refresh or a week away loses nothing. They come
back to where they left off, with one exception: **someone who stops after Chapter III always
resumes at the start of Chapter IV**, never on the dream (section 10).

### 5.1 Opening

| Screen (board) | What it does |
| --- | --- |
| **/year landing** (`Landing`) | This year's books are the hero, not guide busts. One plain line on what it is; "about an hour, six chapters, free"; three short research lines (section 10.1). |
| **Pick your book** (`PickBook`) | A horizontal carousel of this year's covers that loops forever: the centre book large, neighbours peeking either side, swipe plus arrows and dots. "Open your book" goes to the lock screen. |
| **The cover locks** (`Open3-LockBook`) | The chosen cover large with their name. "This is your book for 2027. Once it's open, it's yours, so pick the one you'll want on your shelf." "There's one book for each year." **Open my book** → Contents; **Look again** → Pick your book. |
| **Contents** (`Contents`) | The six chapters as the book's contents: the map of the hour. |

Their name for the cover is asked for when the cover locks (not designed as its own field yet).

### 5.2 Chapter I · The year behind you (about 12 min, 10 steps)

Step numbers match the canvas.

- **Step 1** · **Start · Before you start** (`Ch1-S1`). "Get comfortable. Something warm to drink." Three
  things to know: your writing stays on this device; the ink stays wet until you finish the
  chapter; one step asks about the hard part.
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
  happened to you." Up to three, each with "I'm proud that I…" and "What it took", then one line:
  "What that says about me". It balances a chapter that is otherwise mostly what happened *to*
  them, and it feeds Chapter II's strengths.
- **Step 6** · **The little things** (`Ch1-S5`). Chips for parts of an ordinary day (Mornings, Work, People,
  Home, Evenings, Weekends) change the questions and examples. Two lists, "Made a day better"
  and "Wore me down", with each item tagged by its part of the day.
- **Step 7** · **How you've been living** (`Ch1-S5b`). Tabs: Spare time, Moving, Learning, Money, Home. Two
  plain questions each about this year, and "Mostly, it felt: Good / So-so / Hard".
- **Step 8** · **The hard part** (`Ch1-S6`). A full step for everyone. It's concrete: what happened, what
  helped, what I'd do differently. Then "what would you tell a friend?". There's a **"keep it
  brief"** option and **Samaritans 116 123**, but no skip.
- **Step 9** · **What 2026 taught you** (`Ch1-S7`). One or two lessons, with a hint to look at their three
  remembered things, the hard part and what wore them down.
- **Step 10** · **Name the year** (`Ch1-S8`). Starter chips ("The year I…", "The year of…", "The year
  that…", "My own words"), then a title and one sentence. This heads Part I. **Finish Chapter I.**

After the chapter:
- **Chapter I mark: the year ring** (`Ch1-S8b`).
- **Keep your book** (`Ch1-S9`), the save offer (section 9.2): "Keep my book" in their Arbor
  account, or "Carry on, on this device".
- The ring's share story (`ShareRing`).

### 5.3 Chapter II · Who you are now (about 10 min, 5 steps)

1. **What your year says you care about** (`Ch2-S1`). A "From your year" card of their Chapter
   I moments above 24 values in Arbor's own plain words, plus "+ My own word". They tap 3–5,
   most important first; the order they tap is the rank.
2. **When you lived it, and when you didn't** (`Ch2-S2`). One value at a time, in tabs: "I lived
   it when…" and "I didn't when…", with tap-to-use hints from their year.
3. **What people come to you for** (`Ch2-S3`). Message me when / friends ask me to help with / at
   work I'm the one for / comes easily. "Ask someone" sends the question "What do you come to me
   for?" from their own phone; Arbor sends nothing. Their Chapter I "proud of" answers show above
   it: "What did that take that you could use again?"
4. **What you want to be known for** (`Ch2-S4`). By people close to me, and in my work (the first
   half of the career bridge). Each has an honest check: "Is that what they'd say now? Not yet /
   Getting there / Yes, mostly". **The check prints** in the book.
5. **Right now, I am…** (`Ch2-S5`). A portrait of 3–4 lines, with "your words so far" chips. This
   opens Part II. **Finish Chapter II.**

- **Chapter II mark: the year you've been living** (`Ch2-S6`, set on `Constellations`). See section 7.

### 5.4 Chapter III · Five years from now (about 12 min, plus 5 for the letter; 7 steps)

1. **Set the date** (`Ch3-S1`). December 2031. Their closest people, "the ones you'd most want
   around you in 2031. Just who you choose; nothing is carried over." Each person has a name and
   their age now, typed in, and their age in 2031 fills in. **Nobody from "who mattered" is
   carried forward automatically**, here or anywhere later: it can hold an ex, someone who has
   died, or a boss.
2. **An ordinary weekday** (`Ch3-S2`). "A normal Tuesday in 2031 that you'd be glad to wake up
   to". A card asks what makes an ordinary day good (pace, people, what you look forward to,
   how you feel at the end). Tabs for Morning, Daytime, Evening and Night, each with a positive
   question and a page of room. These scenes become the board.
3. **Your work, and what it gives** (`Ch3-S3`). Four quick questions, one at a time, before any
   writing, each folding into a summary line with "Change":
   1. How do you feel about where your work is heading?
   2. In 2031, where are you? (Same company / A different company / Working for myself / A
      different career / Not working: caring, studying or retired)
   3. A follow-up tailored to the answer to 2, with its own options for each answer.
   4. What matters most (up to two); for "Not working" this becomes "about how you spend your days".

   Changing question 2 clears question 3, and clears question 4 too if it switches between
   working and not working. The exact options are on the canvas and in the decisions log
   (18 Dec). Then the writing: what I spend my days doing; why that, and what I get out of it;
   what it gives other people. Chapter II's "known for at work" shows as "You said". This is
   the career bridge.
4. **The rest of your life** (`Ch3-S3b`). The same five tabs as Chapter I step 7, asked of 2031,
   each showing **this year's answer above it** so the gap is plain.
5. **Who you've become, and who's around you** (`Ch3-S5`). "The kind of person who lives that
   life": "I'm someone who…" × 3, with Chapter II's values as material. Then "The people around
   me then, and what I bring to them" (kinds of people, not names) and "Who inspires me, and
   why". (The separate "kind of people" step with chips was cut on 19 Dec: too abstract.)
6. **A letter from you in 2031** (`Ch3-S6`). A real letter: the date and place, "Dear Sam,", the
   letter, and "Love, me". Prompts for "what would you most want to hear?" There's a required
   **"What nearly got in the way"**, which feeds Chapter IV.
7. **In five years, I want to be…** (`Ch3-S7`). One sentence, which opens Part III. A "Straight
   on" card leads directly into Chapter IV. The button reads "Next: working back to this year".
   **The chapter never ends on a high.**

### 5.5 Chapter IV · Working back to this year (about 14 min, 7 steps)

1. **Two years out** (`Ch4-S1`). Their 2031 sentence is quoted. "December 2028: by then, it's
   true that…" on three lines, written as already true: conditions, not to-dos.
2. **By 31 December: choose three** (`Ch4-S2`). Their three December 2028 lines sit at the top:
   "Choose three at most for 2027: the ones that move your 2028 forward." Options gathered from
   earlier chapters, each tagged with where it came from (Moving, Learning, Work, Spare time,
   Home, Money, Little things), plus "+ Something for 2028". **Three at most, a hard limit**
   ("Three at most. Take one out first."). The rest go to **Not this year**, which comes back
   at the June reset (book page 28). If no Work item is chosen and work came up in Chapter III,
   one line offers it without pushing.
3. **Keep doing, leave in 2026** (`Ch4-S2b`). Chips from Chapter I's little things. Everything
   left behind gets an "Instead of '…', I'll…" line, so goals are things to do, not things to
   stop. What they leave makes room for their three.
4. **A plan for each** (`Ch4-S3`). Tabs for the three. Each has:
   - **This moves me towards, in 2028:** one of their 2028 lines, or "None of them";
   - why it matters to me;
   - in a normal week, it looks like (process goals are welcome);
   - **where the time comes from**, with what they're leaving in 2026 shown as a prompt;
   - **each month, I'll look at:** one simple sign of progress (a count, or one honest question).
5. **When it gets hard** (`Ch4-S3b`). Tabs for the three. Each has:
   - what's most likely to stop me ("in me, not out there");
   - "When ___, I'll ___";
   - **a strength that'll help**, from Chapter II's "what people come to you for" (chips), and how;
   - **"If I miss a couple of weeks, I'll…"**, the way back on.

   The letter's "what nearly got in the way" shows as a prompt.
6. **The honest check** (`Ch4-S4`). A sureness score out of 10 for each ("think about whether it
   fits your real week"); under 7 opens "a smaller version you'd bet on". Then "70% of the way
   on all three, still a good year?" Yes / Not yet ("Then shrink them until it is").
7. **This year is for…** (`Ch4-S5`). One line, which opens Part IV, with the three listed and the
   Not-this-year count. **Finish Chapter IV.**

### 5.6 Chapter V · The board (about 8 min, 5 steps)

The board is always a **3×3 grid**: six scenes from their ordinary days, two tiles of them doing
the work, and a centre tile for the year ("2027 · This year is for…").

1. **Pick six scenes** (`Ch5-S1`). Short phrases taken from their Chapter III writing, grouped as
   "Your ordinary weekday" and "The rest of your life". Six at most. Tap a scene's words to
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
5. **Your board** (`Ch5-S5`). The board, then "One board, three ways": in your book (pages 23–24),
   a print (A4 or A3), your lock screen. Sharing shows the design, never their words or photos.
   **Finish Chapter V.**

### 5.7 Chapter VI · Into the year (about 10 min, 6 steps)

1. **First steps** (`Ch6-S1`). One tab per goal. Each gets a first step (under an hour), a day in
   the next seven (day chips), and "Right after ___", tied to something they already do.
2. **Who's in your corner** (`Ch6-S2`). One person they'll tell about their three, what they'll
   ask them for (Check in with me / Come with me / Tell me honestly / Just know about it), and
   when. "No one yet" swaps to "I'll find someone by ___". **Arbor never contacts that person.**
3. **Your dates** (`Ch6-S3`). A 12-month strip that fills as dates are added.
   - Check-ins, as toggles: each season and the June reset. Monthly check-ins belong to the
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
6. **What goes to your Arbor account** (`Ch6-S6`, added 19 Dec). One screen before sealing.
   **Save the information, keep the writing in the book** (section 11.3).
   - A row for each kind of item, showing their own items (for example "Run twice a week ·
     Health"), each with a switch. All switches start on (proposed; open question 14).
   - Underneath, a plain list called **Stays in your book**.
   - Saving needs an account, so this is where someone signs in or signs up. After that the app
     cards show the items each app will read.
   - Someone who doesn't save keeps everything on the device, and gets the calendar file instead.
   **Finish** → Seal.

### 5.8 Closing

| Screen (board) | What it does |
| --- | --- |
| **Seal your year** (`Close1-Seal`) | A summary row: six chapters, 32 pages, time spent over N sittings. Page 31 at size, with a dashed ring. Beforehand: "Sealing dries the ink on every page and puts today's date on the last one. It takes a second and can't be undone." **Press and hold** for 1.2s while a ring fills; letting go early cancels. The seal drops in and the date appears: "This book is finished · Sealed 5 January 2027". Enter or Space seals from the keyboard. Under reduced motion there's no press animation. Afterwards: "You can still cross a line out and write beside it, and you can always delete your book." |
| **Your book is ready** (`Close2-Ready`) | The sealed cover, then one row per output (section 8): the whole book PDF; page 19 on its own; the board (Print A4/A3, Phone lock screen); the calendar (Add again); "Kept in your Arbor account" (if saved). Then **Share that you did it** → the story card, and **Go to your shelf**. |
| **Share: Instagram story** (`ShareCard`) | 9:16. "I sat down and wrote my 2027." Their sealed book on the table; a bookplate of the effort (time spent, chapters 6 of 6, pages written, the letter from future them, the date sealed); "Make yours · arborapps.co/year". **None of their writing.** |
| **Your shelf** (`Close4-Shelf`) | Their books on a softly lit ledge, the sealed one with its seal, and a dashed "My 2028, new covers next December". The selected book has Open / Download / Delete. There is no "start another" for a year they already have a book for. A "Next: your June reset, Sunday 27 June" card. Footnote: deleting removes it from this device and the account; sealing never stops deleting. |

---

## 6. The book

### 6.1 Page plan (32 pages)

| Page | Board | Content |
| --- | --- | --- |
| 1 | `Book1-Title` | Title: Arbor Planner · My 2027 · their name |
| 2 | `Page02` | Contents: the six parts with numerals, titles, what's inside and page numbers (3, 11, 14, 19, 23, 25), Sealed 31, and the begun and sealed dates |
| 3 | `Book2-PartOpener` | **Part I opens:** the year's name and sentence |
| 4–5 | `BookMonths1`, `BookMonths2` | Month by month, six per page, each with its photo |
| 6 | `Book3-Writing` | What I'll remember (month tag, event, why in italics); who mattered |
| 7 | `Page06p-Proud` | What I'm proud of: three things I did, what each took, and what that says about me |
| 8 | `Page06` | The little things (two columns, part-of-day tags); the hard part |
| 9 | `Page07a-Living` | How I've been living: five rows with the felt mark |
| 10 | `Page07` | What 2026 taught me; "Part I written" with the year ring |
| 11 | `Page08` | **Part II opens:** "Right now, I am…", the ranked values |
| 12 | `Page09` | What I value: lived, and not lived ("Not that I can think of." if no gap) |
| 13 | `Page10` | What people come to me for; known for, with "Now: …" tags; "Part II written" with the constellation |
| 14 | `Page11` | **Part III opens:** "In five years, I want to be…", written December 2026 for December 2031 |
| 15 | `Book4-FiveYears` | December 2031: ages; an ordinary Tuesday; who I've become |
| 16 | `Page13` | My work (the four answers in a 2×2, then the writing); the people around me, and what I bring; who inspires me |
| 17 | `Page13a-RestOfLife` | The rest of my life, 2031, with "This year: <felt>" beside each ("Put it beside page 9") |
| 18 | `Page14` | A letter from me in 2031; "Part III written · read it again in 2031" |
| 19 | `Book5-ThisYear` | **Part IV opens:** this year is for; my three with "Sure: n/10"; Not this year ("back on page 28, in June"). Also the stand-alone fridge page. |
| 20 | `Page16` | Two years out; keep doing, leave in 2026 (struck through, with "Instead, I'll…") |
| 21 | `Page16a-Plans` | My three, planned: moves me towards (2028), why, most weeks, where the time comes from, each month |
| 22 | `Page16b-Hard` | When it gets hard: what could stop me, the "When…, I'll…" plan, a strength, if I miss two weeks; "Part IV written" |
| 23 | `Page17` | **Part V:** my board, with photo credits |
| 24 | `Page18` | The back of the board, mirrored left to right so each back sits behind its tile; "Part V written" |
| 25 | `Page19` | **Part VI:** my first week (with tick boxes); in my corner |
| 26 | `Page20` | My year at a glance: twelve months, dated items with coloured dots (first steps, season check-ins, birthdays, dates), ruled lines; June in amber |
| 27 | `Page21` | Across my life: eight parts, weights, ★, "Quiet this year", "Pulling against each other"; "Part VI written" |
| 28 | `Page29-June` | June, looking again (Sunday 27 June): my three halfway (Keep / Change / Let go, where it's got to), Not this year: still not?, for the second half. Left blank until June. |
| 29–30 | `Page30-Notes`, `Page30b-Notes` | Notes: two ruled pages |
| 31 | `Book6-Sealed` | Sealed: the seal, the date, "Six parts · thirty-two pages", "Open it again on Sunday 27 June 2027, for your June reset on page 28" |
| 32 | `Page24` | Back page: the Arbor mark, "An hour with your year, written in your own words.", the edition, cover, author, address, and "The writing in this book belongs to the person who wrote it. Nothing in it is shared or printed without their say." |

Every page from 6 to 28 has an **empty version** (canvas page "Empty pages"), with ruled lines
and labels and nothing written.

### 6.2 Print rules

- A5 trim (148 × 210 mm; 559 × 794 on the canvas), with bleed and safe margins, embedded fonts,
  and a page count that's a multiple of 4. This makes later print-on-demand cost nothing extra.
- Cream stock `#f6efe0`, near-black ink, Newsreader body at 16px, nothing under 12px, running
  heads and page numbers. Part openers have no running head.
- **Ruled lines** under every answer, in the app and the PDF, so it reads as a notebook.
- **Page 23 (the board) must be a right-hand (odd) page** so its leaf's back is page 24, with the mirrored
  tile backs. Any change to the page plan has to keep this true.
- "Two pages to a sheet" is offered for home printing.

### 6.3 Ink, crossings-out and dates

- While a chapter is open, its pages are wet: edit freely.
- **Finishing the chapter dries it.** The part's last page records "Part N written" and the date
  ("The ink dried on 3 January 2027").
- **Later corrections are crossings-out.** They strike through a line and write beside it, and
  both stay visible in the app and the PDF. This works on a sealed book too.
- **Sealing** dries every page and dates page 27.
- Measure whether a page is full **on the fixed book layout**, not the screen, so zoom and
  screen size never change how much fits.

### 6.4 Photos

Photos are optional everywhere (month pages, board tiles) and never needed.
- They stay on the device with the writing.
- Location and other metadata are stripped on import.
- They're never in the share.
- They're covered by the save offer and by any future print order.

---

## 7. Chapter marks

Each chapter ends with a summary graphic drawn from the **shape** of the answers, with none of
their words, in their cover's colours. A mark appears in three places:
- the app moment after the chapter;
- that part's last book page;
- a share story.

At the end, the six marks together make "My 2027, in six pictures".

| Chapter | Mark | State |
| --- | --- | --- |
| I | **The year ring:** twelve month segments (written months in the cover colour, quiet months pale, the three remembered amber), a dot for each month with a photo, little-things rays inside by part of day (solid "made it better", dashed "wore me down"), "I" at the hub | Designed |
| II | **The year you've been living:** a constellation | Designed and approved |
| III | Horizon | Not designed. Open whether III has a mark, since it runs straight into IV. |
| IV | Three stones | Not designed. p22 has a placeholder. |
| V | Tiles | Not designed |
| VI | Calendar strip | Not designed |

**Constellations.** A constellation is the life they've been living this year, not who they
are, and they aren't all positive. The aim is a moment of "yep, that's been my year". There are
22 of them, all Arbor's own figures, none from real constellations, in five kinds of year:

- **Going somewhere:** Compass, Ladder, Open Road, Open Book
- **Holding things up:** Stones, Lantern, Cradle, Storm
- **In between:** Bridge, Hourglass, Mist, Wheel, Gate
- **Mending:** Sapling, Harbour, Candle, Lone Tree, Broken Bough
- **Good to you:** Hearth, Kite, Orchard, Twin Stars

- **Matching (written 19 Dec, `src/lib/planner/constellations.ts`):** Arbor suggests the nearest,
  leaning on Chapter I and then on values. There's no AI: plain word lists for each figure,
  matched as whole words (or word starts where marked) in their own writing.
  - **Weights:** the year's name, its sentence and the hard part count 3; the moments they'll
    remember 2.5; why they mattered, what 2026 taught them and what they're proud of 2; the
    months, the little things and how they've been living 1.
  - **Shape of the year:** four or more quiet months lean to the Mist (and two or more to the
    Harbour). Two or more parts that felt hard lean to the Stones and the Storm. Three that felt
    good with none hard lean to the Orchard and the Kite.
  - **Values** add a little (1.5 for the first, 1 for the rest): Adventure → Open Road and Kite,
    Family → Hearth and Cradle, Ambition → Ladder, and so on.
  - Ties keep the figures' own order. With nothing to go on, the suggestion is the Compass.
  - Their choice is kept as `mark.c2`; until they choose, the book shows the suggestion.
- **"Why this one"** quotes their own year back to them: "You wrote “…”, and called it “…”." It's
  the sentence the matching word was in, cut to 90 characters. If only values matched: "You put
  Family among what matters most." Because it only ever quotes, the Candle, Storm and Broken
  Bough are never chirpy.
- "Not quite your year? Choose another." from all 22.
- Star labels in the app are moments from their year: up to three, three words each, bright
  stars first. Shared versions are unlabelled (a 1080 × 1350 image made on the device). Page 13
  prints the figure in ink beside "Part II written", with its name.
- **Look (approved):** a starry sky, soft fading glows, an uneven scintillating twinkle and a
  very faint dotted trail. Print is still. The twinkle stops under reduced motion (the canvas
  prototype's SVG animation ignores it; the real build must not).

---

## 8. Outputs

| Output | How it's made | Notes |
| --- | --- | --- |
| **The book PDF** | Built **in the browser** from the book layout, with Newsreader and Poppins embedded | Their writing never goes to a server to make it. Also offered two pages to a sheet. |
| **Page 19 alone** | The same, one page | "For the fridge" |
| **The board print** | In the browser, A4 or A3 | Library photos at print resolution, with credits |
| **The lock screen** | In the browser, as an image sized for the phone | Their words and photos, made on the device |
| **The calendar** | An `.ics` file made in the browser | **Only for people who never save** (19 Dec). For signed-in people, first steps, the June reset and dates go to Core and appear on the Arbor calendar instead. First steps; seasons (Sun 21 Mar, 19 Sep, 19 Dec in 2027); the June reset (last Sunday of June); birthdays and dates. "Add again" re-downloads with the same event ids, so re-adding updates rather than duplicates. |
| **The share card** | Drawn on the server (as now) from a POST body of safe fields only | Cover, time spent, chapters, pages, the letter (yes/no), the sealed date. Never their writing, photos or names. |
| **Chapter mark shares** | Drawn from the mark's shape only | Unlabelled |

**The empty book.** A blank 32-page book (the empty pages) could be offered as a free printable,
to fill in by hand. Not v1, but the empty pages make it nearly free.

---

## 9. Privacy and safety

### 9.1 On the device by default
- People start with no account. Their writing, photos, people's names and birthdays are kept
  **only on their device** until they choose to save.
- On-device storage uses **IndexedDB** (photos make the book too big for `localStorage`), with
  a schema version.
- **Risk:** browsers can clear site storage. Safari, for one, may remove a site's storage after
  a stretch without visits `[check]`. An on-device book can be lost, so:
  - say so plainly at the save offer;
  - give every book a **Download my book file** (a single file they can open again on /year);
  - make keeping it in their account the obvious safe choice.

### 9.2 Keeping it in their account
- The save offer comes after Chapter I (`Ch1-S9`) and again at the end. Saving keeps the book in
  their Arbor account, syncs as they write, and puts it on their shelf on any device.
- "For life" means for as long as they keep their account. They can delete any book, or
  everything, at any time (UK GDPR). Deleting removes it from the device and the account.
- This needs new Core storage (section 11.2), which needs a **migration: ask Vince before making it**.

### 9.3 What never leaves
- **Analytics** never carries writing, names, dates, photos, values, goals, the year's name or
  the constellation. Only which step was reached and which button was tapped.
- **Library photo search** sends only the tile's search words, from our server, never anything
  else they wrote. Check the library's API terms first `[check]`: attribution, embedding in a
  PDF and in a printed book, and whether search must go to them directly.
- **Who's in your corner, "Ask someone"**: Arbor never contacts anyone. Anything sent goes from
  their own phone, in their own words.
- **Saving to their account** sends short items an app can act on (goals, rhythms, dates, people,
  habits: the 18 in section 11.3), each in their own words, each with a switch, and only when
  they save. The writing stays in the book, and no saved item lets anyone piece it back
  together. What they're leaving behind is never saved: only the "I'll…" that replaces it.

### 9.4 Wellbeing
- The hard part (Chapter I step 8) has "keep it brief" and **Samaritans 116 123**. Looking back
  is framed as sense-making, not therapy.
- Mind's card keeps Salus's line: it isn't therapy or a crisis service.
- No claims about mood, health or depression anywhere (section 10.3).

### 9.5 The privacy policy
The existing "3. Arbor Year" section must be rewritten for Arbor Planner:
- the writing and photos are kept on the device;
- the account save and what it stores;
- photo library searches;
- the calendar file;
- the share card;
- deletion.

Two issues already known: the policy's "no analytics" section contradicts the GA4 tag the site
runs, and `privacyEffectiveDate` hasn't been bumped. Both are for whoever owns legal.

### 9.6 Printed copies (later, not v1)
Print-on-demand copies sent to people who pay need, at order time:
- explicit consent;
- the printer named as a processor in the privacy policy;
- the printer deleting files after printing.

---

## 10. Evidence: what we say and what we don't

The research found that the parts of this planner that help people **act** have decent evidence.
The parts that make people **feel** reflective have small or short-lived effects. **Nobody has
tested a planner like this as a whole.** Say that.

### 10.1 On the landing page (three lines, plus the honesty line)
- Writing down and checking your progress helps (strong; Harkin et al. 2016).
- Deciding when and where you'll act helps (strong overall, smaller in daily life; Sheeran et al. 2025).
- Picturing what you want *and* what's in the way beats picturing success alone (moderate; Wang et al. 2021).
- "The evidence backs the parts; nobody has tested a planner like this as a whole."

### 10.2 In each chapter
Each start page has a short "Why" note, and each part opener in the book has "Why this part".
Each says only what its evidence supports. The design rules that come from the evidence:
- **Chapter I:** concrete questions on the hard part, a kindness prompt, "keep it brief" (rumination risk).
- **Chapter II:** values feed goal choice; they aren't presented as a mood booster.
- **Chapter III:** "as well as it realistically could go", who before what, the letter from future you.
- **Chapter III → IV:** the vision is never the last thing; obstacles come straight after.
- **Chapter IV:** at most three goals; framed towards something; obstacles inside you; if-then plans; the sureness check.
- **Chapter V:** ordinary days and doing the work, not trophies. No manifesting language.
- **Chapter VI:** a first step within seven days, one supporter, season check-ins, the June dip
  and reset, and "habits take a couple of months".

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

### 10.4 To verify before any of it ships `[check]`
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

### 11.2 Storage in Core (needs approval)
**Proposed, not made: ask Vince before any migration.**
- A table for planner books: id, owner, year (one per owner), cover, status (writing / sealed), the
  book object as JSON, begun_at, sealed_at, updated_at. Row-level access for the owner only.
- A private storage bucket for their photos, one folder per person.
- Endpoints: list my books, get, save (with a version check so two devices don't overwrite each
  other), seal, delete a book, and delete everything.
- Deleting a book removes its photos too.
- The book is never read by any app, model or analytics. It's a store, not an input.

### 11.3 What goes to the account (changed 19 Dec)

**Save the information. Keep the writing in the book.** Agreed by Vince on 19 Dec, from the Thrive
session; it replaces "only the goal line and its plan". This follows Core's rule that apps keep
raw writing and Core keeps information.

- What's saved is what an app can act on: a goal, a rhythm, a date, a person, a habit. Each
  item is short, a copy of their own words (no rewording, no AI summary), and they can see it.
- **Save the do, not the don't.** From "Instead of scrolling at night, I'll read", Core gets the
  reading habit. What they're leaving stays in the book.
- Every item is written as `actorApp: "user"` with `sourceRef: arbor_planner:<bookId>[:<slot>]`
  and fixed ids (UUID v5 from the book id and slot), so saving again updates rather than
  duplicates.

| # | From the planner | Saved in Core as | Read by |
| --- | --- | --- | --- |
| 1 | **The three goals**: the line and its area | A project, shape `goal`, `primaryDomain` from the area | The area's app; Thrive for when. A Home & admin goal is fully Thrive's |
| 2 | **In a normal week, it looks like** | The goal's rhythm (`goalKind: rhythm`, times a week if they gave a number), with their words | Thrive places it on the week; the person confirms each time |
| 3 | **Why it matters to me** | The goal's why | The area's app |
| 4 | **Where the time comes from** | `details.timeFrom` | Thrive, as a prompt when placing time; never acted on alone |
| 5 | **Each month, I'll look at** | `details.monthlySign` | The area's app, for its own check-in |
| 6 | **When ___, I'll ___** and **If I miss a couple of weeks…** | `details.whenThen`, `details.wayBack` | The area's app; Thrive shows the way back when a rhythm slips |
| 7 | **First steps**: the step, its day, "right after ___" | A dated to-do under the goal, with the anchor in their words | Thrive puts it on the day, after the named routine if it can find one, otherwise asks |
| 8 | **Keep doing** and each **"Instead…, I'll…"** | A shared habit with no time set. **Core matches it against habits it already holds**, so nothing is added twice | Core hands it to Thrive and the area's app |
| 9 | **Birthdays and anniversaries** | People in Core with their `dates` | Kith; Thrive shows them coming up |
| 10 | **Other dates that matter** | Coming up, of the matching kind | Every app; Thrive and Wend plan around them |
| 11 | **Who's in your corner**: the person, what they'll ask for, when they'll tell them | A person linked to the goals as a supporter (`check_in`, `come_with`, `tell_honestly`, `just_know`) | **Kith only.** Arbor never contacts the person |
| 12 | **The check-in wish** | A wish for check-ins, saved on each goal | **Each area's app runs its own check-ins and reviews.** With no app installed for that area, they wait; Thrive doesn't stand in |
| 13 | **The June reset** | **Not saved, for now** (19 Dec). Vince: a nice idea, not a thing to build around. Nothing that goes to the account depends on it | None |
| 14 | **This year is for…** | The year plan entry (`type: plan`, `kind: year_plan`): the line, the range, the three goal ids | Thrive's card; any app's guide can mention it |
| 15 | **A work goal** | Linked to their existing work group or role; if it's new, offered as a project | Telos, Grove; Thrive for when |
| 16 | **The December 2028 lines** | Longer-term goals in their areas, on the **next few years** horizon; this year's goals link to the one they move towards | The long view (below) |
| 17 | **Not this year** | Goals marked **later**, not dropped. They come back in next year's planner, or when a chapter of life they're waiting for begins (a later goal can wait for a chapter). Not tied to June | The long view (below) |
| 18 | **How much each part matters** (the dots they set, `Ch6-S4`) | A gentle lean per area (a little, some, a lot, most), dated, kept from year to year, apart from this year's focus. Never a score; it never caps, blocks or judges; their own life shape wins | **Core, with the life shape** (not with chapters or the long view); every app's planning and guide |

**Stays in the book:** Chapter I (the year behind, the ring, the hard part); Chapter II (who
you are, strengths, the constellation); Chapter III (the five-year picture, the 2031 sentence,
the letter); from Chapter IV the sureness scores, "what's most likely to stop me", the "70% of
the way" answer and what they're leaving; Chapter V (the board, photos, the tile backs); from
Chapter VI the Across-your-life lines and notes (only the dots are saved).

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
- Deleting a book asks "Also remove what went to your account?". If yes, everything with its
  `sourceRef` goes; anything an app has added to since stays unless removed there.
- **Scheduled things live in Core** for signed-in people. The `.ics` file is only for people who
  never save.

**Core work** (on `core/arbor-year`, ask Vince before any migration):
- Reshape `POST /api/year-plan` for these items in one request; `DELETE /api/year-plan/:bookId`
  removes everything from one book.
- New goal details (4, 5, 6, 12), the first-step anchor (7), habit matching on save (8), the
  supporter link (11). Mostly JSON details on existing records: check before assuming no
  migration.
- One new versioned consent for planner items, recorded when they save from `Ch6-S6`.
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
| Organisation (`organisation`) | Thrive | In testing; App Store 12 Jan |
| Purpose (`purpose`) | Telos | Pre-development |
| Experiences (`adventure`) | Wend | In development |
| Growth (`growth`) | Sage | Pre-development |

Stages are read from `src/content/apps.ts` / `roadmap.ts` at build time, never hard-coded.
"Tell me" joins the waitlist with source `arbor_planner:<app>`.

### 11.4 Across your life: how the sorting works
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
  - each output tapped (PDF, page 19, print, lock screen, calendar, share);
  - save offered and accepted;
  - app "Tell me" taps.

  Never any content.

---

## 12. Scope and timing

The 16 Dec plan was to go live **Sun 3 Jan 2027**, with Thrive's App Store launch on **Tue 12 Jan**
taking priority. The design is now much bigger than the quiz:
- about 45 screens;
- a 32-page book;
- an in-browser PDF;
- a calendar file;
- photos;
- a library search;
- an account store.

**It does not all fit by 3 Jan around Christmas and Thrive.** Proposed, for Vince to decide:

**First edition (the launch)** (built 19 Dec on `feature/arbor-year-2de9d7`, not yet merged)
- [x] Opening: landing, pick your book (all six covers), contents. The cover is chosen once; there's no separate lock screen yet.
- [x] Chapters I–VI, every step, kept on the device (IndexedDB), with wet and dry ink, crossings-out and resume (`?b=…&at=…`)
- [x] Board tiles: words in four colours, or their own photos (made smaller, kept on the device)
- [x] Chapter I's year ring and Chapter II's constellation, with the matching rules in section 7
- [x] Seal (press and hold, or Enter), your book is ready, your shelf (on this device)
- [x] The book and page 19 as an A5 print view; "Save as PDF" makes the PDF. There's no separate PDF library.
- [x] The calendar file, with fixed event ids so adding it again updates the same events
- [x] The share card, drawn on the device as a 1080 × 1350 PNG with safe fields only
- [x] "Download my book file" and opening one again
- [x] Take it further: "Tell me" toggles, kept with the book. Nothing is sent yet.
- [x] Analytics events: `planner_start`, `planner_step`, `planner_chapter`, `planner_sealed`, `planner_output`, `planner_tell_me`. Never any content.
- [x] Phones first, and three columns at 1100px and wider (section 3.1); focus rings; reduced motion
- [ ] Privacy policy section rewritten; the `[check]` claims verified or softened
- [ ] An AA contrast pass, and a test on a real phone
- [ ] Across your life: the person sets the dots ("How much does each part matter to you?"); the build still shows the suggestion only
- [ ] `Ch6-S6` What goes to your Arbor account (needs account saving, so it lands with the Core reshape)

**Next (weeks after launch)**
- Keeping the book in their account (the Core migration, after approval) and the shelf across devices
- Carrying goals into Arbor (`POST /api/year-plan`, reshaped)
- Library photos for tiles (once a library and its terms are checked)
- The board as a print and as a lock screen
- Chapter marks III–VI and "My 2027, in six pictures"; the remaining covers' palettes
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

1. **Does the hard part print in the PDF**, or stay in the app only?
2. **Contents' "← Your book"** still goes back to Pick your book after the cover has locked.
   Proposed: point it at the landing, or drop it.
3. **Chapter marks III–VI**: designs, and whether Chapter III has one at all.
4. **Constellations**: whether to add more than 22. (The matching rules are written: section 7.)
5. **Their name on the cover**: where it's asked for (proposed: on the lock screen).
6. **The year's name in the ring share**: an optional toggle to include it, not designed.
7. **Which photo library**, and its terms `[check]`.
8. **Palettes** for Tide, Marmalade, Meadow, Kiln and Weave.
9. **Page 20's spare space**: print the "70% of the way" answer there?
10. **The account store**: approve the Core migration (section 11.2).
11. **Thrive overlap**: keep "Arbor Planner" (the yearly sit-down) and Thrive (day to day)
    clearly different if Thrive takes on check-ins (main session).
12. **Launch date**: 3 Jan or 17 Jan, decided on Mon 28 Dec against the test in section 12.
13. ~~Monthly check-ins~~ **Decided (Vince, 19 Dec):** monthly check-ins belong to the apps. The
    planner has no check-in flow, no monthly calendar dates and no check-ins page; the book
    keeps the season dates, the June reset (p28) and two notes pages.

14. **The account screen's switches**: should every one start on? (Proposed: yes, now that Who's in
    your corner goes only to Kith.)
15. **The check-in wish** (item 12): the planner no longer has a monthly toggle, so where is the
    wish asked? (Proposed: the season check-ins switch on `Ch6-S3`, saved on each goal.)
16. **The long view's Core shape**: Vince answered the horizons, later goals and where "how much
    each part matters" sits on 19 Dec (section 11.3). The field shapes are still for the Aevo work.
17. **How much of the June reset to keep in the planner** (19 Dec): Vince doesn't want it to be
    a big thing. It no longer goes to the account. Still to ask him: keep or drop the date in the
    calendar file, the shelf card, page 28 ("June, looking again") and the June lines on pages 19
    and 31?