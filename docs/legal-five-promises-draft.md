# Privacy policy wording behind the five promises

Status: **on the website since version December 23, 2026, not reviewed by a lawyer.** Vince decided on 22 December 2026 to launch without a review and get one as the company grows. Thrive and Arbor Core still need the same wording. This is a starting point, not legal advice.

The same wording goes into these places, because the website copy mirrors Thrive:

1. Thrive `src/features/legal/content.ts` (the canonical source).
2. Website `src/content/legal.ts` (the mirror), with the new effective date in its header.
3. Arbor Core `legal/account/`, and `CONSENT_VERSIONS.arbor_core` bumped to the new effective date. Every account will be asked to accept again, so send all four changes together.

Text in **bold** is new. The rest of each section stays as it is.

---

## 2. How Arbor apps work together (second paragraph)

**Now:**

> Some information can be kept within the app where you shared it, or marked as locked so other guides do not use it. You can review, remove, or lock information shown in “What Arbor knows” in your account. The app’s own notice explains what it keeps and what it contributes to the shared understanding.

**Proposed (two paragraphs):**

> Some information **stays** within the app where you shared it. **Arbor locks the most sensitive things it learns, so only the guide in that app uses them. You’ll see a lock on those in “What Arbor knows”.** You can review **and** remove information shown **there** in your account. The app’s own notice explains what it keeps and what it contributes to the shared understanding.
>
> **What Arbor learns about you is used to guide you, and for nothing else, except where we need it to keep the Service secure or to meet a legal obligation.**

Facts behind it: Core locks anything with high sensitivity or `avoid` handling and only passes it to the app that learned it (`personalModel.service.ts`, `isLockedEntity` and `entityVisibleTo`). There is no control for a person to lock something. No use of learned facts beyond guidance was found in Core on 22 December 2026; what staff can see in the admin site was not checked.

## 3. Arbor Planner (fourth paragraph)

**Now:**

> On the website we count which steps of the planner people reach, …

**Proposed:**

> **If you say yes to Google Analytics on our website,** we count which steps of the planner people reach, …

## 8. How we use information and our legal bases (first paragraph)

**Now:**

> … our legitimate interests in keeping and improving a secure service, a legal obligation, or your consent.

**Proposed:**

> … our legitimate interests in keeping **the Service secure and working well**, a legal obligation, or your consent. **We do not rely on those interests to use what Arbor has learned about you for anything other than guiding you and keeping the Service secure.**

## 9. Who helps us provide Arbor (list of providers)

**Proposed, added to the list:**

> **Vercel for hosting our website and counting its visits and speed; Google Analytics for counting website visits, only if you say yes;**

Checked 22 December 2026: Vercel serves arborapps.co.

## 10. Advertising and analytics (whole section)

**Now:**

> We do not sell your personal information or use it to target advertising. We do not currently use third-party advertising or cross-company tracking. If we introduce analytics or another materially different use, we will update this policy and provide any additional notice or choice required.

**Proposed:**

> We do not sell your personal information or use it to target advertising. We do not use third-party advertising or cross-company tracking.
>
> **On our website, we ask whether we can use Google Analytics to see which pages and steps people use. It sets cookies and sends information about your visit to Google. It stays off unless you say yes, and you can change your answer at any time under “Cookie choices” at the foot of our pages. We don’t use it on the pages an app opens to sign you in, and we keep Google’s advertising features switched off.**
>
> **We also use Vercel to count visits and measure how quickly pages load. It does not use cookies.** If we introduce another materially different use, we will update this policy and provide any additional notice or choice required.

Checked 22 December 2026: the website tells Google to keep advertising storage, Google signals and ads personalisation off (`countOnly` in `src/lib/visit-count.ts`), whatever the account settings say. Vercel says its counts set no cookies.

---

## Questions for a lawyer, when there is one

- **Is a required yes valid?** “Connect my life to Arbor” has to be accepted before any app works, and brand guide 8.3 now says there is no opting out. Consent that is a condition of the service may not count as freely given for health and wellbeing information (UK GDPR Art. 7(4)). Core’s `legal/README.md` raises the same question.
- **Is “nothing else, except security and the law” tight enough** to publish “Only to help you” on the homepage?
- **What the privacy policy now says about Aevo** (added 30 December 2026, for the wording in sections 4 to 8, 11 and 13):
  - After an account is deleted we keep each AI-use record without the account ID, with no end date. Is that anonymous enough, and how long may we keep it?
  - Events someone added stay after their account goes, with any private address and an internal account reference. That should probably change in Core rather than be explained.
  - Reports are kept after review with no end date. How long is fair, to the person who made it and the person it's about?
  - Which legal basis covers each of these: the automatic backup, reports and blocks, Expo and OpenFreeMap? The policy names bases in general, not one for each use.
  - Where Expo and OpenFreeMap process information, and which transfer safeguard applies. Section 17 stays general.
  - The names of Google Calendar events can reach Anthropic through Aevo's coach. Does that fit Google's rules for calendar information, as well as UK GDPR?
