# Arbor Year

A free life planner on arborapps.co. You score the eight parts of your life, make a
vision board, set one intention for each part and map the next twelve months by season.
At the end you get a result to share: *"Your 2027 is an Explorer year."* When you save, your
plan becomes real goals in Core. Each Arbor app finds its own goals waiting when you open it.

Written 16 Dec 2026. Target for the first version: **live by Sun 3 Jan 2027**, nine days
before Thrive reaches the App Store (Tue 12 Jan). If Thrive's launch needs the time, Thrive
wins and this moves to February.

---

## 1. Why it exists

- **The front door to the whole family.** It runs in a browser, needs no app and no account
  until you save. It follows the friends-first rule: it must work for someone who has
  never heard of Arbor.
- **Onboarding done before download.** By the time someone opens Aevo, Nura or Thrive,
  their guide already knows what they want from the year.
- **It sells the eight apps.** A money intention points to Nura. A travel intention
  points to Wend, with "your trips will be waiting". That makes the founding offer (every
  app, £4 a month) feel real.
- **It makes its own content.** The result card and the year page are made to be shared,
  just when everyone is posting their year plans.

**Fun on the surface, real underneath.** It should feel like a personality quiz: quick,
playful, one question per screen, with a result you want to post. But everything it asks
is something a real planner would ask, and everything it saves is used.

**Our own, not a copy.** Take the *job* of popular paper planners and personality quizzes,
not their look, names or section titles. Never name another planner or creator in the
product or its marketing. No wizard, house or wand imagery: the world is Arbor's tree and
its eight guides.

---

## 2. Any time of year

Arbor Year plans **the next twelve months from the month you start**, in four seasons, not
calendar quarters.

| When someone starts | Title | The twelve months |
| --- | --- | --- |
| 1 Nov to 31 Jan | "Plan 2027" (the coming or current year) | Jan to Dec of that year. If it's already January, the year still runs Jan to Dec. |
| Any other month | "Plan your next twelve months" | This month to the same month next year |

- Seasons are labelled by month ("Spring · Mar to May"), so they work in either hemisphere.
  Use the person's own seasons where we know their location. Otherwise show only the month ranges.
- A person can have one **current** year plan. Starting again archives the old one, which
  stays readable ("Your 2027") for the yearly look back.
- December and January are the main moment. The landing page and copy change with the
  season, but the flow is the same all year.

---

## 3. The flow

There's one question per screen, a progress bar that grows like a branch, and a guide
character on every screen (see `shared/design-system/characters-and-animation.md`).
It should take about 8 to 12 minutes, and every step except the first can be skipped.
Answers are kept in the browser as you go, so a refresh or coming back later loses nothing.

### 0 · Landing (`/year`)
- The headline changes with the season: "What's your 2027?" or "What's your next twelve months?"
- One button: **Start my year**. It's free, there's no sign-up, and it says "about 10 minutes".
- Below that: a few example result cards and how it works in three steps.

### 1 · Where you are now
- Eight cards, one for each part of life, with each guide's colour and character. Each has a
  slider from 1 to 10: "How's this part of your life right now?"
- The cards use plain names: **Health, Money, Mind, Experiences, Organisation, Purpose,
  People, Growth**. The Core ids (`health`, `finance`, `wellbeing`, `adventure`,
  `organisation`, `purpose`, `connections`, `growth`) never appear on screen.
- When all eight are done, the eight scores build a small tree: branches are longer where
  a score is higher. It's a quick, satisfying first picture to look at, never a judgement.

### 2 · Plant your seeds (what this year is about)
- "You have 12 seeds. Plant them where you want this year to grow."
- Tap a part of life to drop a seed. A part can hold up to 5 seeds, and at least 2 parts
  must have seeds.
- This is the heart of the result. It also becomes the person's wanted mix in Core
  (section 5).

### 3 · Vision board
- For each part with seeds, there's a screen to **pick 3 words and up to 3 images** that
  feel like that part of the year going well.
- Words come from a list for each part of life, plus free text. Images come from a
  curated library we own or license: no uploads in the first version, and no AI-generated
  images in the library.
- At the end, the board for the whole year is shown as a collage. It can be saved as an
  image straight away.

### 4 · One intention each
- For each part with seeds: "By <end month>, I want to…", typed freely.
- **Help me word it** (optional): the guide for that part suggests two or three sharper
  versions from what's already been picked. It's short text from the Claude API through
  Core's LLM gateway, and it's cheap. The person always chooses or edits, and nothing is
  saved without their say. This needs a limit on suggestions for each device and person,
  and the same safety screen on typed words as Aevo's onboarding.
- Each intention gets a quick type, asked in plain words: "Is this…"
  - **something regular** (run three times a week) → goal kind `rhythm`
  - **something with a date** (a trip, a race, a wedding) → `trip`
  - **a number to reach** (save £3,000, read 20 books) → `count`
  - **a piece of work** (launch my side project) → `project`

### 5 · Your twelve months
- There are four season columns. For each intention: "What would be a good sign by the end
  of each season?" Each answer is one line and is optional.
- The "something with a date" type asks for the date and puts it in the right season.

### 6 · The result
- **"Your 2027 is an Explorer year."** Under it: *"…with a Coach in your corner."*
- There's a one-line reason in the guide's own voice, the eight-part tree, and the intentions.
- **Share:** a portrait card for stories and a square card for the feed, both made as an
  image with a small Arbor mark and `arborapps.co/year`. Sharing doesn't need an account.
- **Print my year:** a one-page A5 PDF with the tree, vision board, intentions and seasons.

### 7 · Save it (the account step)
- "Keep your year and let your guides help with it." **Save my year** creates an account or
  signs in with the website's existing sign-in. The draft survives sign-in through the
  same kind of short-lived handoff as `src/lib/pending-auth.ts`.
- After saving, there's a **Your year starts in…** card for each part with seeds:
  - Live apps (Thrive; Aevo and Salus in beta) → "Open in Aevo, your plan is waiting", with
    the download or beta link.
  - Apps that aren't out yet → "Wend opens in spring. Your trips will be there." Each
    sends a one-tap early-access request.
- The founding offer comes once, at the very end, and never blocks anything.

---

## 4. How the result is chosen

Each part of life has its guide:

| Part (Core id) | Guide | App |
| --- | --- | --- |
| Health (`health`) | Coach | Aevo |
| Money (`finance`) | Money manager | Nura |
| Mind (`wellbeing`) | Companion | Salus |
| People (`connections`) | Connector | Kith |
| Organisation (`organisation`) | Assistant | Thrive |
| Purpose (`purpose`) | Mentor | Telos |
| Experiences (`adventure`) | Explorer | Wend |
| Growth (`growth`) | Tutor | Sage |

Score each part as **seeds × 2 + room to grow**, where room to grow is
`(10 − now score) ÷ 3`. The highest is the **year guide** ("an Explorer year") and the
second is the **one in your corner**. If two parts tie, the one with more seeds wins, then
the order in the table above. Every guide has its own written result text, so all 64
pairs read well. Write 8 lead texts and 8 "in your corner" lines, then check the
combinations read naturally.

The result must never feel like a diagnosis. No part of life "fails", low scores are
called "room to grow", and Mind always keeps Salus's line: it isn't therapy or a crisis
service.

---

## 5. What gets saved to Core

Everything goes into Core's existing models. **No new goal system and no website
database tables for plan data.** The website only keeps the draft in the browser until it's saved.

| Arbor Year piece | Core model | Shape |
| --- | --- | --- |
| Each intention | **Project, shape `goal`** (`projects` module) | `title` = intention, `primaryDomain` = its part, `goalKind` from the "Is this…" answer, `targetAt` = end of the twelve months (or the date for `trip`), `measure` for `count` goals, `purpose` = the vision words, `sourceRef` = `arbor_year:<yearPlanId>` |
| Seasonal signs | **Life entries, type `milestone`**, `parentEntryId` = the goal's entry | `title` = the line, `latestAt` = the end of that season |
| A trip's or goal's money, if given | The goal's `cost` (shared cost contract) | Nura plans for it with no extra work |
| Seeds | **The wanted mix** (the `life_shape` preference), **only if the person has none yet** | Seeds become hours as a share of their free time. If a mix already exists, it's left alone, and the seeds stay only in the plan's `detail`. (A `life_shape_hint` won't work: Core only counts hints from the app that owns that part of life.) Read `shared/design-system/life-shape-and-planning.md` first. |
| The whole plan (scores, seeds, vision, result, year range) | **Life entry, type `plan`, kind `year_plan`**, with the rest in `detail` | One `active` plan for each person. The previous plan is `completed` when a new one is saved. |
| Now scores | **Personal-model state axes**, one for each part (for example `measured.<area>.life_satisfaction`) | Only if `docs/axis-governance.md` allows it. Otherwise they stay in the plan's `detail` for now. |

**How the apps pick it up:** apps already list goals by domain
(`GET /api/projects?shape=goal`) and sync life entries through `/changes`. So the first
version needs **no app changes** for goals to appear. Each app's onboarding can then read
the `year_plan` entry to start with the person's intention, which is the follow-up for each app.

**Checked in Core and Thrive (16 Dec):**
1. **Who writes it:** `actorApp: "user"`. `ProjectActor` is `ArborAppId | 'user'`, and the
   connected-app check only applies to real app ids. The person is the author, which is
   true. Where it came from is recorded in `sourceRef` (`arbor_year:<yearPlanId>`). No new app id is needed.
2. **Goals show in Thrive:** yes. Thrive syncs every Core project with shape `goal` into its
   goals list (`apps/thrive/src/services/coreProjects/mapping.ts`), with its part of life and
   target date. **Milestones don't show yet.** Thrive only shows milestones it made itself, and
   goals from Core come in with none. The seasonal signs are still saved to Core, so a later
   Thrive change, or the "Your year" view, can show them. That isn't needed for 3 Jan.
3. **Saving is one Core endpoint:** `POST /api/year-plan`, a new `year-plan` module mounted like
   `/api/projects` (`interactionLimiter, requireAuth, accountAccess`). It calls
   `createProject`, `appendLifeEntryEvents` and the life-shape write on the server. Each goal and
   milestone gets a **fixed id** (a UUID v5 from the year plan id plus its part of life or
   season), so saving again updates the same goal instead of making a second one. It needs tests
   like the module's neighbours.

---

## 6. Build notes

- **Where:** `websites/arbor-website`, routes `src/app/year/` (`/year`, `/year/start`,
  `/year/result`). Read `AGENTS.md` first: this Next.js version differs from what you'd expect.
- **Core calls** go through `src/lib/arbor-core.ts`, using the same pattern the profile and
  subscription pages use. Tokens stay on the server.
- **The draft** is a single object in `localStorage` (`arbor_year_draft_v1`) with a schema
  version.
- **Share cards** are drawn on the server with the Next.js image response, in portrait and
  square, with no personal data in the URL.
- **The PDF** is printed from a dedicated print page (`/year/print`) with A5 print CSS,
  not made by a PDF library.
- **Analytics** use the existing GA4 setup. Track each step reached, where people drop off,
  share taps, print taps, saves and taps on each app card. Never send answers or
  intentions to analytics.
- **Polish:** run `shared/design-system/polish.md` before it's called done. Full screens use
  `svh`, there's a visible focus ring, one highlight per screen, and it comes first on mobile:
  most people will arrive from TikTok or Instagram on their phones.
- **Privacy:** add a short section about Arbor Year to the privacy page. Intentions can be
  personal, so they're never public. The share card shows only what the person chose to include.

---

## 7. Scope for 3 Jan, and later

**In the first version**
- [ ] Landing, with copy that changes with the season
- [ ] Steps 1 to 6 with drafts kept in the browser
- [ ] The result logic, and the 8 lead texts and 8 "in your corner" lines
- [ ] Share cards (portrait and square) and Print my year
- [ ] Save: sign-in handoff and `POST /api/year-plan` in Core
- [ ] "Your year starts in…" cards with the right link for each app
- [ ] Analytics events and the privacy page section

**Can slip to the week after if needed:** "Help me word it" (the AI suggestions),
location-aware season names, and the now-score axes.

**Later**
- Each app's onboarding starts from the person's intention (Aevo and Thrive first).
- Thrive gets a **Your year** view: the twelve months, with goals and milestones from every app.
- A look back at mid-year and at the end of the year, led by the year guide.
- Grove's Canopy shows the year plan, and you can go back to it there.
- Photo uploads on the vision board.
- Shareable result links (`/year/r/<id>`) with a preview image, which need to be safe to make public.

---

## 8. Plan for the next two weeks

| Days | Work |
| --- | --- |
| Thu 17 – Sat 19 Dec | Check the Core questions in section 5. Design the flow on the canvas: landing, one step, result and card. Write the result texts. |
| Sun 20 – Wed 23 Dec | Build steps 0 to 5 with drafts kept in the browser. Collect the image library for the vision board. |
| Thu 24 – Sun 27 Dec | Christmas. Keep it light: result screen and share cards. |
| Mon 28 – Wed 30 Dec | Core `POST /api/year-plan`, the sign-in handoff and save, and the app cards. |
| Thu 31 Dec – Sat 2 Jan | Print page, analytics, privacy page, polish checklist, and testing on phones. |
| Sun 3 Jan | Live. The first posts go out (this replaces the content plan's first January slot). |

**Content to go with it:** "What's your 2027?" result-card posts, Vince's own result as the
first one, a short screen recording of the flow and a carousel of the eight results. Add
these to the content plan for the week of 28 Dec and the first week of January.
