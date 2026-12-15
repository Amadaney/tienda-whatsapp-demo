# Dulce Cacao — small shop with WhatsApp orders (demo)

**🔗 Live demo / Demo en vivo: [dulce-cacao-demo.netlify.app](https://dulce-cacao-demo.netlify.app)** · Guía en español: [GUIA-ES.md](GUIA-ES.md)

<p align="center">
  <a href="https://dulce-cacao-demo.netlify.app"><img src="docs/preview-desktop.png" width="76%" alt="Dulce Cacao: desktop view"></a>
  <a href="https://dulce-cacao-demo.netlify.app"><img src="docs/preview-mobile.png" width="22%" alt="Dulce Cacao: mobile view"></a>
</p>

A one-page online shop for a small business. Customers browse the products, build an order in the browser and send it to the shop as a ready-made WhatsApp message. No payments, no accounts, no backend.

**Demo project by Linda Liu.** "Dulce Cacao" is a fictional Ecuadorian craft chocolate shop. The phone number, the reviews and the opening hours are examples, not real data. It is built to be reused as a template for real small businesses (bakeries, coffee shops, florists, local stores).

| Desktop | Mobile |
|---|---|
| ![Desktop catalog with filters](docs/screenshots/desktop-catalog.jpg) | ![Mobile order panel](docs/screenshots/mobile-order.jpg) |

## What it does

- **Spanish and English.** Spanish at `/`, English at `/en/`, with a language switch and `hreflang` links.
- **Catalog of 10 products** from a JSON file, with a category filter and a search box (it ignores accents and capital letters, so "reposteria" finds "Repostería").
- **Cart in the browser.** Quantities, remove, total in USD. Saved in `localStorage` (wrapped in `try/catch`, so it still works in private mode).
- **"Order by WhatsApp" button.** Builds the order text (items, total, name, pickup or delivery, note) and opens `https://wa.me/<number>?text=...`. The number is a fake example.
- **Sections:** hero, catalog, how to order (3 steps), where the cacao comes from, sample reviews (clearly marked), FAQ, location and contact.
- **Accessible:** one `h1` per page, visible focus ring, skip link, native `<dialog>` for the cart (focus trap and Esc for free), `<details>` for the FAQ, every control reachable by keyboard, body text at 8:1 contrast.
- **Subtle motion:** the hero fades in once, cards lift 2px and photos zoom 3% on hover, the cart badge bumps. All of it turns off with `prefers-reduced-motion`.
- **Basic SEO:** title, meta description, canonical, Open Graph and Twitter card (the share image is generated at build time).

## Run it

Needs Node 22 or newer.

```bash
npm install
npm run dev       # http://localhost:4321
npm run build     # static site in dist/
npm run preview   # serve dist/ locally
```

To reuse it for another business, edit `src/data/site.ts` (name, WhatsApp number, area, hours), `src/data/products.json` and the texts in `src/i18n/ui.ts`, and replace the photos in `src/assets/photos/`.

## How it is built

```
src/
  data/products.json    catalog (names and descriptions in ES and EN)
  data/site.ts          business details, WhatsApp number, hours
  i18n/ui.ts            every text in both languages
  scripts/cart.ts       cart logic: storage, totals, WhatsApp message (no DOM)
  components/           one Astro component per section + CartDrawer
  layouts/Base.astro    <head>, SEO tags, header, footer, cart
  pages/                / , /en/ , /creditos/ , /en/credits/
```

- **Astro 7, plain CSS, a little TypeScript.** No React, no Tailwind, no extra dependencies. Astro renders the whole page to static HTML; the only JavaScript is the cart, the filter and the mobile menu.
- **Images** go through `astro:assets`: they are resized and converted to WebP/AVIF at build time, with `srcset` and lazy loading.
- **Money is counted in cents** (`Math.round(price * 100)`) so totals never show `0.30000000000000004`.
- **The cart only stores ids and quantities.** Prices and names always come from the catalog, so an old saved cart can't show stale prices, and unknown ids are dropped.

## Design decisions

Palette and type (why, in five lines):

1. Bone ground `#e5e1d8`: the colour of cacao butter and kraft paper, warm without being beige-on-beige.
2. Dark-chocolate ink `#2a1d17` instead of black: every line of text reads as chocolate, and it is 12.5:1 on the ground.
3. Cacao-leaf green `#456f3a` for the one action colour: it points to WhatsApp without copying its brand green, and it is the only saturated colour on the page.
4. Vollkorn, a sturdy book serif, for headings: it feels made by hand, like a bakery or deli sign, not like a tech startup.
5. Work Sans for text and prices: plain and very legible at 15–16px on a phone.

Other choices: square-cornered photos with no filters, one button style, one dark band (the cacao story) and the rest flat colour. Three-step numbers are set large in the serif as the one typographic "moment" of the page.

## Photo credits

All photos are free-licence stand-ins from Wikimedia Commons, used until the business has its own. Full list with authors and links: `/creditos/` on the site and `src/data/credits.json`.

| Photo | Author | Licence |
|---|---|---|
| [Cocoa beans in cocoa pod (hero)](https://commons.wikimedia.org/wiki/File:Cocoa_beans_in_cocoa_pod_at_El_Trapiche,_Costa_Rica.jpg) | Aude | CC BY-SA 3.0 |
| [Chocolate](https://commons.wikimedia.org/wiki/File:Chocolate_(194411207).jpeg) | M Wright | CC0 |
| [Cocoa nibs in bowl](https://commons.wikimedia.org/wiki/File:Cocoa_Nibs_in_Bowl.jpg) | Ll1324 | CC0 |
| [Cocoa beans](https://commons.wikimedia.org/wiki/File:Cocoa-1580724.jpg) | radziomors | CC0 |
| [Nuts & Chocolate](https://commons.wikimedia.org/wiki/File:Nuts_%26_Chocolate_(4804572704).jpg) | Katrin Gilger | CC BY-SA 2.0 |
| [Hot chocolate bomb](https://commons.wikimedia.org/wiki/File:Trending_Hot_Chocolate_Bomb_or_Hot_Cocoa_Bomb_-_Gujarat_-_SHAILI_008.jpg) | Shaili Sharma | CC BY-SA 4.0 |
| [Hot chocolate](https://commons.wikimedia.org/wiki/File:Hot_chocolate_(Unsplash).jpg) | Alisa Anton | CC0 |
| [Hot chocolate (1)](https://commons.wikimedia.org/wiki/File:Hot_chocolate_(1).jpg) | Jo Anslow | CC BY-SA 2.0 |
| [Making chocolate cake](https://commons.wikimedia.org/wiki/File:Making_chocolate_cake.jpg) | Roozitaa | CC BY-SA 3.0 |
| [Making petit chocolate cake](https://commons.wikimedia.org/wiki/File:Making_Petit_chocolate_cake.jpg) | Roozitaa | CC BY-SA 3.0 |
| [Chocolate muffins](https://commons.wikimedia.org/wiki/File:Making_chocolate_muffins_no_butter_no_oil.jpg) | Roozitaa | CC BY-SA 4.0 |
| [Theobroma cacao](https://commons.wikimedia.org/wiki/File:20260317_Theobroma_cacao_01.jpg) | Flocci Nivis | CC BY 4.0 |
| [Cacao beans](https://commons.wikimedia.org/wiki/File:Cacao_beans.jpg) | Isai Symens | CC BY-SA 4.0 |
| [Cocoa beans (sack)](https://commons.wikimedia.org/wiki/File:Cocoa_beans.jpg) | Mikkel Houmøller | CC BY-SA 4.0 |
| [Cacao pods in Altamira](https://commons.wikimedia.org/wiki/File:Cacao_pods_in_Altamira,_Dominican_Republic_(original).jpg) | Yuet Man Lee | CC BY-SA 4.0 |

Photos were resized and converted to WebP/AVIF; the catalog photos are cropped to squares.

## What I'd improve next

- **Real photos** of the products on one backdrop and one light. The stand-ins don't match each other.
- **A small admin** (or a Google Sheet / headless CMS) so the owner can change prices and stock without touching JSON.
- **Unit tests** for `src/scripts/cart.ts` with Vitest (totals, bad localStorage data, the message text), and `astro check` in CI.
- **Self-hosted fonts** instead of Google Fonts, for speed and privacy.
- **Delivery zones with prices** in the cart, and "out of stock" per product.
- **Analytics on the WhatsApp click** to know how many orders start on the site.
