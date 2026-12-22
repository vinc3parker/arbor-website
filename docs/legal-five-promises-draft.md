# Draft: privacy policy wording behind the five promises

Status: **not applied.** For the UK lawyer's review first. Written 22 December 2026 after checking the homepage's five promises against the policy and the code. This is a starting point, not legal advice.

Once approved, the same wording goes into these places, because the website copy mirrors Thrive:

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

> **Vercel for our website’s visit and speed counts; Google Analytics for website visit counts, only if you say yes;**

Check: whether Vercel also hosts the website in production, and say so if it does.

## 10. Advertising and analytics (whole section)

**Now:**

> We do not sell your personal information or use it to target advertising. We do not currently use third-party advertising or cross-company tracking. If we introduce analytics or another materially different use, we will update this policy and provide any additional notice or choice required.

**Proposed:**

> We do not sell your personal information or use it to target advertising. We do not use third-party advertising or cross-company tracking.
>
> **On our website, we ask whether we can use Google Analytics to see which pages and steps people use. It sets cookies and sends information about your visit to Google. It stays off unless you say yes, and you can change your answer at any time under “Cookie choices” at the foot of our pages. We don’t use it on the pages an app opens to sign you in.**
>
> **We also use Vercel to count visits and measure how quickly pages load. It does not use cookies.** If we introduce another materially different use, we will update this policy and provide any additional notice or choice required.

Check: Google Analytics settings (Google signals and ads personalisation should be off, or the “cross-company” sentence is not true), and that Vercel’s counts need no consent.

---

## Questions for the lawyer

- **Is a required yes valid?** “Connect my life to Arbor” has to be accepted before any app works, but brand guide 8.3 says “Not now” should still let each app work on its own. Consent that is a condition of the service may not count as freely given for health and wellbeing information (UK GDPR Art. 7(4)). Core’s `legal/README.md` raises the same question.
- **Is “nothing else, except security and the law” tight enough** to publish “Only to help you” on the homepage?
