# The email that says an app is open

People can leave an address to hear when an Arbor app opens: at the end of the planner, or on the website's waitlist. This is how they're told. It's sent with [Resend](https://resend.com), on its free plan.

The words are in [`email.mjs`](../scripts/launch-email/email.mjs), one set per app.

## It can't cost anything

- **The stop at 1,000.** Resend is free for up to 1,000 people, and $40 a month after that. Before adding or emailing anyone, the script counts everyone Resend holds. If it would go past 1,000 it stops, adds nobody and emails nobody.
- **No card on the account.** Resend has no extra charges on its free plan, so without a card there's nothing to take. Leave the card off, and don't upgrade.

If the list passes 1,000, that's a decision for Vince: pay for a month, or send another way.

## Who gets it

| Where they left it | What they were told | Gets this email | Gets any other email |
|---|---|---|---|
| The planner (`planner`, `planner:aevo`…) | When Aevo opens, and each new Arbor app. Nothing else | Yes | **Never** |
| The website (`website`) | New app access, and updates from Arbor | Yes | Only Arbor updates |
| Anywhere else | Not checked | No, and `check` says how many | No |

In Resend they're all on one list, "Hear when Arbor apps open", with where they came from kept as `source`. **Send nothing else to that list.**

## Who's been told, and who has stopped

- **Told:** each person is marked `told_aevo` with the date, in Resend. The script won't send the same email twice, and stops if anyone is already marked.
- **Stopped:** every email has a "Stop these emails" link. Resend marks that person as unsubscribed and leaves them out from then on. Leaving their address again doesn't undo it.
- **Asked to be deleted:** delete them in Resend (Contacts) and in Supabase (`waitlist`). Resend stores its data in the United States.

## How it's set up

- **The account** is Vince's own at [resend.com](https://resend.com), on the free plan. Checked 27 December 2026: 0 of 1,000 people, no emails to a list ever sent.
- **The address** is `hello@arborapps.co`. `arborapps.co` was added and verified on 27 December 2026, in Ireland, with five records in Vercel's DNS: `resend._domainkey`, `send` (two), `rsend` and `_dmarc`. Leave open and click tracking off. It can send but has no inbox, so replies go to Vince's Gmail. `mail.arborapps.co` is separate and sends the sign-up emails: leave it alone.
- **The key** is in `.env.resend` in this repo's main folder, which Git ignores: one line, `RESEND_API_KEY=` and the key, with full access. Never paste it into a chat.
- **The page people see when they stop** has its words in Resend, under Settings, Unsubscribe page.
- **Lists:** the free plan allows three. This uses two, one of them for tests.

The script also reads the waitlist, using the Supabase address and key already in arbor-core's `.env` on Vince's Mac.

## Sending a test

From this repo's main folder:

```bash
node --env-file=.env.resend scripts/launch-email/run.mjs test --to you@example.com
```

Tried for real on 27 December 2026, from `hello@mail.arborapps.co` before the address changed: it arrived, the stop link worked, and the script then refused to email that address again.

It goes to that one address and nobody else. Then press "Stop these emails" in it, and check that the person shows as unsubscribed in Resend. To test again, subscribe them again there.

## On the day

Before anything else, two things must be true: Aevo is on the App Store and downloads on a real iPhone, and the website's privacy policy that names Resend is live.

1. **See who's waiting.** Changes nothing.

   ```bash
   node --env-file=.env.resend --env-file=../../services/arbor-core/.env scripts/launch-email/run.mjs check
   ```

2. **Copy them into Resend.** Emails nobody.

   ```bash
   node --env-file=.env.resend --env-file=../../services/arbor-core/.env scripts/launch-email/run.mjs add
   ```

3. **Send yourself the real one,** with Aevo's App Store link, and press the button on your phone.

   ```bash
   node --env-file=.env.resend scripts/launch-email/run.mjs test --to you@example.com --link https://apps.apple.com/gb/app/NAME/idNUMBER
   ```

4. **Send it.** It says how many people it's about to email and asks you to type "send to" and that number. Only a person at a terminal can do this step. Leave the window open until it says "Done".

   ```bash
   node --env-file=.env.resend scripts/launch-email/run.mjs send --link https://apps.apple.com/gb/app/NAME/idNUMBER
   ```

5. **Look in Resend** an hour later, under Broadcasts, for how many arrived, bounced and stopped. Read any replies.

If launch day moves, just don't send. Nothing goes by itself.

## The next app

Add its words to `email.mjs`, get them approved, and use the same steps with `--app thrive`.

## Checking the script

```bash
node --test scripts/launch-email/launch-email.test.mjs
```

The tests use a pretend Resend, so they reach nobody.
