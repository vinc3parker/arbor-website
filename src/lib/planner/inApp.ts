// Instagram, TikTok and others open links in a browser of their own. A book begun there stays there: it isn't in Safari or
// Chrome, and it may be cleared. So it's said on the first screen, before there's anything to lose.

const APPS: [RegExp, string][] = [
  [/Instagram/, "Instagram"], [/Barcelona/, "Threads"], [/FBA[NV]|FB_IAB/, "Facebook"], [/musical_ly|BytedanceWebview|TikTok/i, "TikTok"],
  [/Snapchat/, "Snapchat"], [/Pinterest/, "Pinterest"], [/LinkedInApp/, "LinkedIn"],
];

export const inApp = (ua: string): string => APPS.find(([is]) => is.test(ua))?.[1] ?? "";
export const ownBrowser = (ua: string): string => (/iP(hone|ad|od)/.test(ua) ? "Safari" : "Chrome");
