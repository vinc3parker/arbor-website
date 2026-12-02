# Draft: legal wording for the free tier and store billing

Status: **applied on 2 December 2026** as proposed, without the optional "Check" items. Thrive `src/features/legal/content.ts`, website `src/content/legal.ts` and Core `CONSENT_VERSIONS.arbor_core` (`arbor_core@2026-12-02`) all carry it.

When you approve it, the same wording has to go into three places, because the website copy mirrors Thrive:

1. Thrive `src/features/legal/content.ts` (the canonical source).
2. Website `src/content/legal.ts` (the mirror), with the new effective date in its header.
3. Arbor Core `CONSENT_VERSIONS.arbor_core`, bumped to the new effective date. Every account will be asked to accept again.

Only three paragraphs change. Text in **bold** is new. Items marked "Check" are choices for you: drop them if you don't want them.

---

## Privacy Policy

### 6. Membership and payments (replaces the whole paragraph)

**Now:**

> If you join a paid membership, we and our payment provider Stripe process information needed to set up and manage your membership, including its plan, status, renewal or end date, and payment history. Stripe handles your full payment card details; Arbor does not receive or store the full card number. If you use an access code or trial, we record the access granted and when it ends so we can manage your membership correctly.

**Proposed:**

> If you join a paid membership **on the website**, we and our payment provider Stripe process information needed to set up and manage your membership, including its plan, status, renewal or end date, and payment history. Stripe handles your full payment card details; Arbor does not receive or store the full card number. **If you join in an app through the App Store or Google Play, Apple or Google takes the payment. Our subscription service provider RevenueCat tells us which membership you bought, its status, its renewal or end date, and the store's reference for the purchase, linked to your Arbor account. We do not receive your payment details from Apple or Google.** If you use an access code or trial, we record the access granted and when it ends so we can manage your membership correctly. **If you use the free tier, we count how much of its monthly allowance you have used so we can apply its limits.**

Facts behind it: the apps log in to RevenueCat with the Arbor user id; Core stores `store_product_id`, `store_original_transaction_id`, status, period end and `store_event_at`; free use is counted per month in `taste_usage`.

### 8. Who helps us provide Arbor (one sentence changes)

**Now:**

> These currently include Supabase for account authentication and databases; Railway for Arbor Core hosting; Anthropic for AI responses you request; Stripe for website membership payments; and Apple and Google for app distribution and platform services.

**Proposed:**

> These currently include Supabase for account authentication and databases; Railway for Arbor Core hosting; Anthropic for AI responses you request; Stripe for website membership payments; **RevenueCat for memberships bought through the App Store or Google Play;** and Apple and Google for app distribution, platform services **and in-app payments**.

---

## Terms of Service

### 9. Membership and access (replaces the whole section)

**Now:**

> Some features may require a paid membership, trial, or access code. Before you purchase a membership, we will show its price, billing period, and applicable renewal and cancellation terms. Membership status and any access-code or trial end date determine which membership features are available. Payment and subscription management are handled through the payment or app-store provider shown when you subscribe; its terms may also apply.

**Proposed (two paragraphs):**

> **Every Arbor account includes a free tier. In the apps that offer it, the free tier includes the features and the monthly allowance of guide use described in the app and on our membership page.** Some features require a paid membership, trial, or access code. Before you purchase a membership, we will show its price, billing period, and applicable renewal and cancellation terms. Membership status and any access-code or trial end date determine which membership features are available. Payment and subscription management are handled through the payment or app-store provider shown when you subscribe; its terms may also apply.

> **If you buy a membership in an app through the App Store or Google Play, Apple or Google takes the payment and their terms apply. The membership renews automatically at the end of each billing period until you cancel it in your App Store or Google Play account settings; it can't be cancelled from the Arbor website or by asking us. When you cancel, it stays active until the end of the period you have paid for. Refunds for store purchases are requested from Apple or Google and decided under their policies.**

Check:

- **"We may change what the free tier includes, and will update the description in the app and on our membership page when we do."** Not included above. Add it only if you want that right in the Terms.
- **"it can't be cancelled … by asking us"**: true today (Arbor can't cancel a store subscription), but you may prefer just "in your App Store or Google Play account settings".
- **Refunds**: Apple decides App Store refunds. In Google Play, the developer *can* also refund through the Play Console, so the draft says "requested from Apple or Google" rather than "we can't refund". If you'll handle Play refund requests yourselves, say so here.
- The draft doesn't repeat Apple's "turn off at least 24 hours before the period ends" rule. Apple's purchase sheet and App Store Connect metadata still need their own required auto-renewal text. That goes in the app, not in this document.
