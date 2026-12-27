This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Planner photo search

The planner's board (`/year`) can search for photos on Pixabay. Set this in Vercel and `.env.local`. Without it the search
is hidden, and people can still add or paste their own.

| Variable | Purpose |
| --- | --- |
| `PIXABAY_API_KEY` | From a free Pixabay account (pixabay.com/api/docs). Used on the server only. |

## Business portal maps

The `/business` portal shows Leaflet maps. Set these in Vercel (and `.env.local`
to match production locally):

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_MAPBOX_TOKEN` | Public Mapbox token (`pk.`), restricted to Arbor's domains in the Mapbox account. |
| `NEXT_PUBLIC_MAPBOX_STYLE` | Optional; defaults to `mapbox/light-v11`. |

Without a token the maps fall back to OpenStreetMap's public tiles, which are
only for local development. Mapbox's free allowance covers commercial use;
beyond it, tile requests are billed.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
