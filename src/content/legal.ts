/**
 * Legal content for the Arbor website — the Privacy Policy and Terms of Service
 * rendered at /privacy and /terms.
 *
 * ────────────────────────────────────────────────────────────────────────────
 * SYNC SOURCE (do not fork the wording):
 *   Thrive repo → src/features/legal/content.ts
 * This file is a mirror of that canonical source. When the wording changes
 * there, update it here too (and bump CONSENT_VERSIONS.arbor_core in Arbor Core
 * to the new effective date so users re-accept). Keep the two in step.
 * Current version / effective date: Privacy Policy December 31, 2026; Terms
 * December 28, 2026. From December 29 the website is ahead of Thrive's copy:
 * the order for bringing the rest into step is in ROADMAP.md.
 * ────────────────────────────────────────────────────────────────────────────
 *
 * Framed for Arbor as a connected family of guide apps. Account-wide data flows
 * are described here; app-specific practices and choices must be explained in
 * each app before the relevant feature is used.
 *
 * NOTE FOR MAINTAINERS: "Arbor" is used as the operating name; replace it with
 * the registered legal entity (and company number/registered address) once
 * formed, and revisit the subprocessor list, transfers, and analytics sections if
 * the app's data practices change (e.g. adding Sentry). These documents are a
 * solid starting point, not legal advice, and no lawyer has reviewed them. Vince
 * decided on 22 December 2026 to launch without a review and get one as the
 * company grows; the questions to ask are in docs/legal-five-promises-draft.md.
 */

export interface LegalSection {
  heading: string;
  /** Anchor for linking straight to the section (#arbor-year, the Arbor Planner section). */
  id?: string;
  /** Ordered paragraphs. */
  body?: string[];
  /** Optional bullet list rendered under the paragraphs. */
  bullets?: string[];
}

export interface LegalDoc {
  id: "privacy" | "terms";
  title: string;
  /** Human-readable effective date. */
  effectiveDate: string;
  /** Lead paragraphs shown under the title. */
  intro: string[];
  sections: LegalSection[];
}

/** Shared identifiers so the app and site read the same values. */
export const LEGAL_META = {
  provider: "Arbor",
  appName: "Thrive",
  contactEmail: "vinc3.parker@gmail.com",
  website: "arborapps.co",
  effectiveDate: "December 28, 2026",
  /**
   * Arbor-wide account and privacy notice revision.
   */
  privacyEffectiveDate: "December 31, 2026",
  governingLaw: "England and Wales",
  homeCountry: "the United Kingdom",
} as const;

export const PRIVACY_POLICY: LegalDoc = {
  id: "privacy",
  title: "Privacy Policy",
  effectiveDate: LEGAL_META.privacyEffectiveDate,
  intro: [
    "This Privacy Policy explains how Arbor (“Arbor”, “we”, “us”) handles your information across your Arbor account, our family of personal guide apps, and related services (together, the “Service”). Arbor brings specialist guides for different parts of life together around one account.",
    "Arbor is based in the United Kingdom. This policy describes the information used across the Arbor service. Each app is at a different stage and may handle its own content differently; before you use a feature that needs app-specific information or device access, the app will explain what it needs and ask for any required permission or consent.",
    "In brief: your account details let you sign in and manage access; each app handles the information you share with it; and selected summaries may be shared between guides only after you separately agree to connect your apps. The Privacy Policy itself does not turn on device permissions or give every app access to every kind of information.",
  ],
  sections: [
    {
      heading: "1. Your Arbor account",
      body: [
        "When you create an account, we collect your email address and password to authenticate you. We also store the profile details you provide, which can include your first and last name, date of birth, gender, and address. You can review and update these details in your account.",
        "We record which Arbor apps are connected to your account, your consent choices and their versions, and your membership or access status. These records help us provide the service you chose, keep it secure, and show which features you can use. One Arbor account works across the Arbor apps.",
      ],
    },
    {
      heading: "2. How Arbor apps work together",
      body: [
        "Each guide uses what you choose to share with it to give support in that area. If you separately agree to “Connect my life to Arbor”, selected summaries or useful facts an app has learned may be added to your shared Arbor understanding so another guide can take relevant context into account. This is not a blanket transfer of every message, journal, transaction, or record between apps.",
        "Some information stays within the app where you shared it. Arbor locks the most sensitive things it learns, so only the guide in that app uses them. You’ll see a lock on those in “What Arbor knows”. You can review and remove information shown there in your account. The app’s own notice explains what it keeps and what it contributes to the shared understanding.",
        "What Arbor learns about you is used to guide you, and for nothing else, except where we need it to keep the Service secure or to meet a legal obligation.",
      ],
    },
    {
      heading: "3. Arbor Planner",
      id: "arbor-year",
      body: [
        "You can use Arbor Planner (arborapps.co/year) without an account. Your book then stays in this browser, where we can’t see it. If you clear your browser, it’s gone, so save it or download a copy.",
        "Save it to your Arbor account and you can open it wherever you log in. A planner can hold personal things, so your book and its photos are encrypted, and unlocked only when you use them. We don’t read them, and neither do our apps or their AI guides.",
        "You can choose to pass goals on to your Arbor apps. The apps and their AI guides see those goals and the plan you made for them, and nothing else from your book. You can take them back at any time.",
        "You can delete your book whenever you like. If you delete your account, your book goes too.",
        "The photo search for your vision board uses Pixabay. It starts with the name you gave that part of the board, such as “Friendship”, and you can change it. Only the search words are sent, through our website and its host, Vercel. The photos load straight from Pixabay, so it receives your IP address and browser details, as any website does.",
        "Prints, PDFs, calendar files and pictures to share are made in your browser, and nothing is shared unless you choose to. Your book file contains your writing and photos, so keep it somewhere safe.",
        "If you leave your email address to hear when Arbor apps open, we use it only for that. Nothing from your book goes with it. You can stop the emails or ask us to delete your address at any time.",
        "We count how far people get in the planner, so we can see where it could be clearer. We keep only daily totals, with nothing about you or what you wrote, and without cookies. If you say yes to Google Analytics, it counts the steps you reach too, and never what you wrote. If you choose “No thanks” when we ask to count your visits, you’re left out of both.",
      ],
    },
    {
      heading: "4. Information in each app and device permissions",
      body: [
        "The information an app handles depends on its purpose. It may include what you type or create, preferences, plans, or information you choose to connect from another service. Some app content may be stored on your device; other information may be sent to Arbor’s servers to provide account, sync, or guide features. Check the notice in the app for the details that apply to that app and feature.",
        "Some apps keep a backup with your Arbor account, so your things come back if you lose or change your phone. Aevo does this automatically while you’re signed in. Its backup holds nearly everything in the app, including your training, the health information it has read, injuries, notes, saved places and the routes of runs you’ve finished.",
        "We use a backup only to bring your things back. Your guides don’t read it, and it isn’t sent to an AI provider. It’s encrypted on its way to us and where it’s stored, but not end to end, so it’s technically possible for Arbor to read it. A backup is included when you download a copy of your data, and is deleted when you delete your account. Turning off health and training information in Aevo deletes its backup and stops new ones. You can also remove it in “What Arbor knows”, along with your Garmin connection and club results, but Aevo then makes a new backup the next time it’s due.",
        "An app may ask for access to a device feature or connected service, such as your calendar, health information, or financial account. You are shown a separate explanation and permission or consent request where required. You can decline optional access and manage device permissions in your device settings; a feature that depends on a permission may then be unavailable.",
      ],
    },
    {
      heading: "5. Location, Apple Health, calendars and notifications in Aevo",
      id: "aevo",
      body: [
        "Aevo asks before it uses your location, Apple Health, your calendars or notifications, and it works without them. You can change your mind in Aevo or in your phone’s settings.",
        "Location: Aevo uses your location to show places and events near you, and to record an outdoor run. If you also choose to keep recording while your screen is locked or you’re in another app, Aevo uses your location in the background. That happens only during a run you started, and stops when the run ends. The route is saved with the run on your phone and in your backup. Aevo’s coach is given the distance and pace of a run, never its route. When you look for places or events, the area you’re looking at is sent to Arbor to find them. Apple’s maps service may be used to turn a location into the name of a place.",
        "Apple Health: Aevo reads your workouts, heart rate, resting heart rate, heart rate variability, active energy, steps, walking and running distance, swimming strokes, sleep, VO2 max and weight, as far as you allow each one. It adds nothing to Apple Health. We use what it reads to plan and adjust your training and to show your progress, and never for advertising.",
        "When you talk to Aevo’s coach, some of that goes to Anthropic so it can answer you: the past week’s sleep, heart rate variability, resting heart rate, steps and active energy, your weight, and recent workouts with their distance, pace, heart rate and energy. Averages, such as how you usually sleep, and your latest weight can also become part of your shared Arbor understanding, described in section 2.",
        "Calendars: if you share your iPhone’s calendars, Aevo sends Arbor the names of the calendars and the times you’re busy, from a week ago to eight weeks ahead. It leaves out what each event is. If you connect Google Calendar, Arbor keeps the names and times of your events, from the day before to about five weeks ahead each time it checks. Your Arbor apps plan around these times, and the names of Google events can be included in what Aevo’s coach sends to Anthropic. We keep them until you stop sharing or disconnect, and then delete them.",
        "Notifications and updates: if you allow notifications, we keep a notification token and an install ID for your phone, linked to your account, until you sign out or delete your account. Notifications, including their words, travel through Expo and then Apple or Google. Aevo also asks Expo for app updates. Expo receives an install ID, the type of phone system and the app’s version and, after a crash, a short piece of the error text. Your Arbor account isn’t named in that request.",
      ],
    },
    {
      heading: "6. Clubs, events and other people",
      id: "clubs-and-events",
      body: [
        "Clubs and events are shared with other people, so some of what you do in them can be seen by others.",
      ],
      bullets: [
        "People in your club see your name as it is on your Arbor account, your role, your position if you’ve given one, your answers to sessions, when you’ve said you’re out and when you’ll be back, and the first names of guests you bring. We remove guests’ names two weeks after the session.",
        "Whoever runs the club also sees who has asked to join and who came, and can correct attendance and results.",
        "You choose whether your club sees your challenge results, the training you’ve ticked off, your weeks in a row and your totals.",
        "Your club doesn’t see your email address, birthday, training plan, health information or location. Someone who searches for a club that’s listed sees its name, sport and rough area, not who is in it.",
        "If you add an event, your name is shown to people who can open it, and you see the name of everyone who answers. Other people see how many are going. They see names only if you open the guest list, and only of guests who chose to show theirs.",
        "If you give a private address for an event, only you and the people going can see it. Anyone else who can open the event sees a rough area.",
        "Someone who enters your whole username can see your first name. You can turn this off.",
        "If you report a person, club or event, we keep who reported it, the reason, the name shown at the time and any club it was in. People at Arbor review reports. An event or club that three people report is hidden from search, and we can hide content or stop an account from taking part. We don’t tell the person you reported. We keep a report after it’s reviewed. It goes when the person who made it removes their training information in “What Arbor knows” or deletes their account, or when the person it’s about deletes theirs.",
        "If you block someone, neither of you sees the other in member lists, in any Arbor app. We keep your list of blocked people with your account.",
      ],
    },
    {
      heading: "7. AI features",
      body: [
        "When you use an AI feature, the app sends your request and the relevant information needed to answer it to Arbor Core. Arbor Core sends that information to Anthropic to generate the response. This may include your message and relevant context from the app or your shared Arbor understanding. The app’s AI notice explains the feature and any separate consent required. If you do not use an AI feature, your content is not sent to an AI provider for that feature.",
        "In Aevo, AI is used in your introduction and when you talk to the coach. Depending on what you ask, the coach’s context can include your plan and goals, recent sessions, injuries, body measurements and food targets, your calendar and the information from Apple Health described in section 5.",
        "Each time AI is used, we record the app, the kind of task, the AI model, how much was processed, what it cost, how long it took and when. We use this to manage costs and count free allowances. It doesn’t include what you wrote or the reply.",
        "AI responses can be inaccurate, incomplete, or unsuitable for your circumstances. They are not a substitute for professional medical, mental-health, legal, or financial advice. Review suggestions and use your own judgement.",
      ],
    },
    {
      heading: "8. Health, wellbeing, and other sensitive information",
      body: [
        "Some Arbor guides may work with health, training, financial, or wellbeing information. The app-specific notice identifies the information involved, and the app asks for any separate consent required before processing it. Optional connected information can be turned off in the relevant app or service; you can also remove shared information Arbor holds in “What Arbor knows”.",
        "We do not treat agreeing to the account Terms and Privacy Policy as consent to every sensitive-data feature. Each app explains its own data choices. You can withdraw a consent at any time; the feature that depends on it may then be unavailable. Where an app has its own switch or settings for this, you can do it there. Otherwise, contact us and we’ll do it for you.",
        "In Aevo, you can turn off AI, or health and training information, in You, under “Account & privacy”. If you turn AI off, nothing you write in Aevo goes to Anthropic. If you turn off health and training information, Aevo stops reading Apple Health and Garmin, the coach’s AI pauses, and Arbor deletes its copy: your backup, your body goal, and what Aevo shared about your training and injuries. Arbor keeps when you’re free to train, your places, what your gym or classes cost, any plan to get new shoes, and the rules Aevo gave your other apps, such as a light day after a hard session. Your training stays on your phone. Your other Arbor apps then see only when you’re training. Things you agreed to separately, such as your Garmin connection and what you share with a club, have their own controls.",
      ],
    },
    {
      heading: "9. Membership and payments",
      body: [
        "If you join a paid membership on the website, we and our payment provider Stripe process information needed to set up and manage your membership, including its plan, status, renewal or end date, and payment history. Stripe handles your full payment card details; Arbor does not receive or store the full card number. If you join in an app through the App Store or Google Play, Apple or Google takes the payment. Our subscription service provider RevenueCat tells us which membership you bought, its status, its renewal or end date, and the store’s reference for the purchase, linked to your Arbor account. We do not receive your payment details from Apple or Google. If you use an access code or trial, we record the access granted and when it ends so we can manage your membership correctly. If you use the free tier, we count how much of its monthly allowance you have used so we can apply its limits.",
      ],
    },
    {
      heading: "10. How we use information and our legal bases",
      body: [
        "We use your information to operate and secure your account, provide the apps and features you choose, maintain your membership, respond to support requests, and meet legal obligations. Depending on the purpose, our legal basis may be providing the service under our agreement with you, our legitimate interests in keeping the Service secure and working well, a legal obligation, or your consent. We do not rely on those interests to use what Arbor has learned about you for anything other than guiding you and keeping the Service secure.",
        "Where an app processes special-category information such as health or wellbeing data, it will explain the relevant information and ask for the required separate consent. You can withdraw consent as described in section 8; this does not affect processing that already took place before withdrawal.",
      ],
    },
    {
      heading: "11. Who helps us provide Arbor",
      body: [
        "We use service providers to run Arbor, and share only the information they need for their role. These currently include Supabase for account authentication and databases; Railway for Arbor Core hosting; Anthropic for AI features; Stripe for website membership payments; RevenueCat for memberships bought through the App Store or Google Play; Vercel for hosting our website and counting its visits and speed; Resend for sending the emails you ask for when Arbor apps open; Pixabay for the photo search in Arbor Planner; Expo for delivering notifications and app updates; OpenFreeMap for the maps in Aevo, which receives the area of the map you’re viewing and your IP address; Google Analytics for counting website visits, only if you say yes; and Apple and Google for app distribution, platform services and in-app payments. An app may also connect to an outside service when you choose to enable that feature; the app will explain this at the point of connection.",
      ],
    },
    {
      heading: "12. Advertising and analytics",
      body: [
        "We do not sell your personal information or use it to target advertising. We do not use third-party advertising or cross-company tracking.",
        "On our website, we ask whether we can use Google Analytics to see which pages and steps people use. It sets cookies and sends information about your visit to Google. It stays off unless you say yes, and you can change your answer at any time under “Cookie choices” at the foot of our pages. We don’t use it on the pages an app opens to sign you in, and we keep Google’s advertising features switched off.",
        "We also use Vercel to count visits and measure how quickly pages load. It does not use cookies. Arbor Planner has its own daily totals too, explained in section 3. If we introduce another materially different use, we will update this policy and provide any additional notice or choice required.",
      ],
    },
    {
      heading: "13. How long we keep information",
      body: [
        "We keep account and shared-understanding information while your account is active. You can remove shared information or request account deletion from your account. Information held on your device or within an app may need to be deleted there as well; the app explains how.",
        "We may retain limited records after account deletion where needed to meet legal, tax, accounting, security, or dispute-resolution obligations. Payment records may be retained for the period required by law.",
        "Some things stay after an account is deleted. We keep the record of AI use described in section 7, without your account ID. We hold your username for 90 days so nobody else can take it straight away, with nothing to say whose it was. Clubs you started stay for the people in them. Events you added to Arbor’s calendar can stay too, including any address you gave and an internal account reference, but without your name. Cancelling an event doesn’t remove it. If you’d like one removed, contact us.",
      ],
    },
    {
      heading: "14. Your choices and rights",
      body: [
        "You can see and manage information Arbor has learned in “What Arbor knows”, update your account details, manage consent choices, and request a copy or deletion of your account. You can also withdraw optional permissions or consents in the relevant app or device settings. Some information is needed to provide a feature, so removing it or withdrawing consent may make that feature unavailable.",
        "Depending on where you live, you may have the right to access, correct, delete, or receive a copy of your information, object to or restrict some processing, and complain to a data protection authority. To exercise a right or ask a privacy question, contact vinc3.parker@gmail.com.",
      ],
    },
    {
      heading: "15. Security",
      body: [
        "We use safeguards intended to protect information, including encrypted connections and access controls. No method of storing or transmitting information is completely secure.",
      ],
    },
    {
      heading: "16. Who can use Arbor",
      body: [
        "Arbor accounts are for people aged 18 or over. If you believe a person under 18 has created an account, please contact us.",
      ],
    },
    {
      heading: "17. International data transfers",
      body: [
        "Some service providers may process information outside the United Kingdom. Where required, we use a recognised transfer mechanism or other safeguard under applicable data protection law.",
      ],
    },
    {
      heading: "18. Changes to this policy",
      body: [
        "We may update this Privacy Policy from time to time. We will revise the “Effective” date above and, for material changes, provide additional notice where appropriate.",
      ],
    },
    {
      heading: "19. Contact us",
      body: [
        "If you have questions about this policy or your information, contact us at vinc3.parker@gmail.com.",
      ],
    },
  ],
};

export const TERMS_OF_SERVICE: LegalDoc = {
  id: "terms",
  title: "Terms of Service",
  effectiveDate: LEGAL_META.effectiveDate,
  intro: [
    "These Terms of Service (“Terms”) explain the agreement between you and Arbor (“Arbor”, “we”, “us”) when you use an Arbor account, our personal guide apps, and related services (together, the “Service”). Arbor is based in the United Kingdom. One Arbor account can connect you to guides for different parts of life; each app may have additional terms and notices for its own features.",
    "By creating an account, you agree to these Terms and acknowledge the Arbor Privacy Policy. You also confirm separately that you are 18 or older. To use the connected Arbor service, you must give a separate yes to sharing selected information between your guides; this is not folded into agreement to these Terms. You can review and remove information in “What Arbor knows”, and withdrawing that connection may make connected features unavailable. App-specific data choices, device permissions, and any required feature consents are explained separately. Agreeing to these account Terms does not itself grant every app access to every type of information or device feature.",
  ],
  sections: [
    {
      heading: "1. Eligibility",
      body: [
        "Arbor accounts are for people aged 18 or over. By creating an account, you confirm that you meet this age requirement.",
      ],
    },
    {
      heading: "2. Your account",
      body: [
        "You agree to provide accurate account details, keep your login credentials secure, and take responsibility for activity under your account. One Arbor account signs you in across the Arbor family of apps. Keep your profile up to date and tell us promptly if you believe your account has been compromised.",
      ],
    },
    {
      heading: "3. Licence to use the Service",
      body: [
        "Subject to these Terms and any membership or access requirements shown for a feature, we grant you a personal, limited, non-exclusive, non-transferable, and revocable licence to use the Arbor apps available to your account for your own personal, non-commercial purposes.",
      ],
    },
    {
      heading: "4. Acceptable use",
      body: ["You agree not to:"],
      bullets: [
        "use the Service in violation of any law or the rights of others;",
        "reverse engineer, decompile, or attempt to extract the source code of the app, except where permitted by law;",
        "interfere with, disrupt, or place undue load on the Service, or access it by automated means or scraping;",
        "introduce malware or attempt to gain unauthorised access to the Service or other users’ data; or",
        "misuse the Service in any way that harms Arbor, the Service, or other users.",
      ],
    },
    {
      heading: "5. Your content",
      body: [
        "You retain your rights to the information and content you provide to Arbor. You allow us to process it only as needed to provide, secure, and support the Service, as explained in the Privacy Policy and the relevant app notice. This may include sending a request and relevant context to our AI provider when you use an AI feature. We do not claim ownership of your content or sell it for advertising.",
      ],
    },
    {
      heading: "6. AI features",
      body: [
        "Some Arbor guides use AI to personalise suggestions and help you think through your goals. AI output can be inaccurate, incomplete, or unsuited to your particular circumstances. It is not professional medical, mental-health, legal, or financial advice. Review suggestions and use your own judgement before relying on them. The app will tell you when a feature uses AI and whether a separate consent is required.",
      ],
    },
    {
      heading: "7. Guidance and important decisions",
      body: [
        "Arbor provides self-help guides and general information, not professional services. No Arbor app is a healthcare provider, medical device, crisis service, or substitute for advice from a qualified medical, mental-health, legal, or financial professional. If you need urgent help, contact local emergency services or a qualified professional.",
      ],
    },
    {
      heading: "8. Third-party services",
      body: [
        "Some features rely on third-party services, such as app stores, payment providers, AI providers, or a service you choose to connect. Their own terms and privacy notices may apply to your use of those services. The relevant app will explain third-party connections where they are offered.",
      ],
    },
    {
      heading: "9. Membership and access",
      body: [
        "Every Arbor account includes a free tier. In the apps that offer it, the free tier includes the features and the monthly allowance of guide use described in the app and on our membership page. Some features require a paid membership, trial, or access code. Before you purchase a membership, we will show its price, billing period, and applicable renewal and cancellation terms. Membership status and any access-code or trial end date determine which membership features are available. Payment and subscription management are handled through the payment or app-store provider shown when you subscribe; its terms may also apply.",
        "If you buy a membership in an app through the App Store or Google Play, Apple or Google takes the payment and their terms apply. The membership renews automatically at the end of each billing period until you cancel it in your App Store or Google Play account settings; it can’t be cancelled from the Arbor website or by asking us. When you cancel, it stays active until the end of the period you have paid for. Refunds for store purchases are requested from Apple or Google and decided under their policies.",
      ],
    },
    {
      heading: "10. Cancelling and refunds",
      id: "cancelling",
      body: [
        "Cancel any time. You won’t be charged again. When your membership ends, your account goes back to free, and everything you’ve made stays yours.",
        "Changed your mind? You can cancel within 14 days of joining, for any reason. Your membership ends straight away, and we’ll refund what you paid, the way you paid, within 14 days. If you asked us to start straight away when you joined, and agreed to pay for the days you’ve had, we take those off first. The day you join and the day you cancel both count: pay £4.99 for a 31-day month, cancel on day 5, and you’d get £4.19 back.",
        "After that, your membership carries on until the end of the month you’ve paid for, and we don’t refund part of a month. If we charged you by mistake, or something we sold you didn’t work, tell us and we’ll put it right. Your legal rights stay the same.",
        "Where to cancel. If you joined on our website, cancel in your Arbor account. You can also email us and we’ll do it for you. If you joined in an app, Apple or Google took the payment, so cancel and ask for refunds there.",
        "Reminders. If you joined on our website, we’ll email you every six months, 7 to 14 days before that month’s payment, with the date, the amount and how to cancel.",
        "Founding members: the founding price lasts as long as your membership does. If it ends, joining again is at the price on sale that day.",
      ],
    },
    {
      heading: "11. Changes to the Service",
      body: [
        "We may add, change, or remove features, or suspend or discontinue the Service or any part of it, at any time. We will make reasonable efforts to give notice of significant changes where practical.",
      ],
    },
    {
      heading: "12. Termination",
      body: [
        "You may stop using the Service and delete your account at any time (Settings → Delete account). We may suspend or terminate your access if you break these Terms or where necessary to protect the Service or other users.",
      ],
    },
    {
      heading: "13. Disclaimers",
      body: [
        "The Service is provided “as is” and “as available.” To the fullest extent permitted by law, and except as expressly stated in these Terms, we make no warranties about the Service — for example, we do not warrant that it will be uninterrupted, error-free, or secure, or that content will always be preserved. How information is stored and backed up can differ between apps; check the relevant app notice and keep copies of information that matters to you.",
      ],
    },
    {
      heading: "14. Liability",
      body: [
        "Nothing in these Terms limits or excludes our liability where it would be unlawful to do so — this includes liability for death or personal injury caused by our negligence, and for fraud or fraudulent misrepresentation.",
        "Subject to the paragraph above, and to the fullest extent permitted by law, Arbor will not be liable for any indirect or consequential loss, or for any loss of data, profits, or goodwill, arising out of or relating to your use of the Service; and our total liability for any claim relating to the Service will not exceed the greater of the amount you paid us for the Service in the twelve months before the claim, or £50.",
        "If you are a consumer, you have legal rights that these Terms do not affect.",
      ],
    },
    {
      heading: "15. Indemnification",
      body: [
        "You agree to indemnify and hold Arbor harmless from any claims, damages, or expenses arising out of your misuse of the Service or your breach of these Terms.",
      ],
    },
    {
      heading: "16. Governing law and disputes",
      body: [
        "These Terms are governed by the laws of England and Wales. You and Arbor submit to the exclusive jurisdiction of the courts of England and Wales. If you are a consumer resident elsewhere in the United Kingdom, you may also bring proceedings in your home courts, and the mandatory consumer-protection laws of your home nation continue to apply to you.",
      ],
    },
    {
      heading: "17. Changes to these Terms",
      body: [
        "We may update these Terms from time to time. We will revise the “Effective” date above, and for material changes we will provide additional notice where appropriate. Your continued use of the Service after changes take effect means you accept the updated Terms.",
      ],
    },
    {
      heading: "18. Contact us",
      body: ["Questions about these Terms? Contact us at vinc3.parker@gmail.com."],
    },
  ],
};

export const LEGAL_DOCS = {
  privacy: PRIVACY_POLICY,
  terms: TERMS_OF_SERVICE,
} as const;

export type LegalDocId = keyof typeof LEGAL_DOCS;

/** Narrow an arbitrary route param to a known legal doc id. */
export function isLegalDocId(value: string | undefined): value is LegalDocId {
  return value === "privacy" || value === "terms";
}
