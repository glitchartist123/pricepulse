# PricePulse

**Every store. One smarter decision.**

A shopping intelligence app for India. It compares products and whole baskets across stores and ranks them by the real payable total.

Live site: https://pricepulse-vulg96.freebuff.site

## Run it

```bash
npm install
npm run dev      # http://localhost:3000
```

Production build: `npm run build && npm start`.
Cloudflare Worker build: `npm run build && npm run build:worker`.

## Where the data comes from

- **Open Prices (Open Food Facts)** — real, dated price records from named Indian stores. Public read API, no key, ODbL licence. This is the live source for groceries.
- **Retailer partner APIs** — Amazon India, Flipkart, Croma, Reliance Digital, Myntra, AJIO, Blinkit, Zepto, Instamart, BigBasket. Each needs an approved account. Until then the adapter shows no price at all.
- **Demo catalogue** — labelled sample prices for exploring the basket optimiser. Off by default. Switch it on in the search filters or the basket.

No scraping, no invented endpoints, no fabricated live results. A price is marked live, observed, cached, unavailable or sample — nothing else.

## Architecture

```
server/
  index.ts     Express API + Vite middleware (local development)
  config.ts    Environment holder shared by Node and the Worker
  live.ts      Open Prices client, store mapping, real price history
  adapters.ts  Retailer adapter registry, credential checks, status
  catalog.ts   Demo catalogue and retailer fee model
  engine.ts    Search, variant matching, totals, one-store + split optimiser
worker/
  index.ts     Cloudflare Worker: /api routes + static assets
src/
  lib/         Shared types, API client, local storage store
  components/  Design system, layout, charts
  pages/       Home, Search, Product, Basket, Dashboard, Admin, SignIn
```

## API

| Route | Purpose |
| --- | --- |
| `GET /api/search?q=&mode=&sort=&budget=&demo=` | Product comparison |
| `GET /api/product/:id?demo=` | Offers + price history |
| `POST /api/basket/optimise` | One-store and split-basket optimisation |
| `GET /api/integrations` | Adapter status and live source health |
| `GET /api/meta` | Stores, categories, brands, popular searches |

## Basket optimiser

1. Resolve each basket line to an in-stock offer per store.
2. Price one-store plans: subtotal + one delivery fee + one platform fee, with free-delivery thresholds.
3. Search every partition of the basket across stores (exact subset DP) for the cheapest split.
4. Recommend a split only when it is cheaper after all known fees. Then rank by the chosen priority: cheapest, fastest, convenience or balanced.

When a store does not publish fees, the total is the item subtotal and the comparison is marked incomplete. No fee is estimated.

## Savings

Savings are recorded only when you act on a comparison: highest verified total minus the total you chose. Unverified discounts never count. The dashboard explains this.

## Monetisation

Affiliate links, premium subscriptions, retailer partnerships, labelled sponsorships and analytics. A sponsored result can never replace the cheapest verified recommendation.
