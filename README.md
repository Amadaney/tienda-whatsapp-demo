# Dulce Cacao: a small shop the owner runs alone

A bilingual one-page shop for a small business, with an owner panel. Customers build an order and send it as a ready-made WhatsApp message. The owner changes products, prices, photos, promos, hours and texts from a phone, sees the result live, and publishes.

**Demo project by Linda Liu.** "Dulce Cacao" is a fictional Ecuadorian chocolate shop. In the demo, the panel saves only in the visitor's browser, so anyone can try it at `/panel/`.

| Shop | Owner panel |
|---|---|
| ![Shop on desktop](docs/screenshots/desktop-hero.jpg) | ![Panel with live preview](docs/screenshots/panel-desktop.jpg) |
| ![Order on a phone](docs/screenshots/mobile-order.jpg) | ![Panel on a phone](docs/screenshots/panel-mobile.jpg) |

## What it does

- **Shop:** search and category filters, promos with automatic start and end dates, sold-out products, "open now" from the weekly hours, cart and WhatsApp order. Spanish at `/`, English at `/en/`.
- **Panel:** autosaved draft, live preview of the real page (phone or desktop), undo, a list of what will change before publishing, checks that block mistakes (a product with no price, a promo with no dates), and a history to go back to.
- **Photos:** resized and converted to WebP on the owner's phone before upload.
- **Safe to hand over:** colours and layout are fixed, so an edit can't break the design.

## Run it

Needs Node 22 or newer.

```bash
npm install
npm run dev       # http://localhost:4321, panel at /panel/
npm test          # rules, order, rendering and database permissions
npm run build     # static site in dist/
```

Without environment variables it runs in demo mode. For a real client, follow `docs/INSTALAR-CLIENTE.md` (Spanish).

## How it is built

```
src/
  data/contenido.json   starting content: everything the owner can edit
  lib/rules.ts          promos, hours, prices, checks, list of changes (pure functions)
  lib/render.ts         content -> HTML, used at build time and in the browser
  lib/store.ts          where content lives: the browser (demo) or Supabase
  lib/cart.ts           order logic and WhatsApp message
  scripts/site.ts       browser code of the shop
  panel/                owner panel (Preact)
supabase/panel.sql      tables, permissions and the publish function
```

- **Astro 7, plain CSS, TypeScript.** The shop is static HTML with about 27 KB of its own JavaScript before compression. Only the panel loads Preact.
- **One set of render functions** draws the page at build time and again when newer content arrives, so the site, the preview and the published page can't disagree.
- **Publishing is one database transaction** with a version check: if two people edit at once, the second one gets a warning instead of overwriting the first.
- **Permissions live in the database** (row level security). `tests/panel-sql.test.ts` runs the real SQL in Postgres and checks that strangers can't publish, read drafts or upload photos.
- **All owner text is escaped**, links must be `https`, and a Content Security Policy blocks foreign scripts.

## Not included

Online payments, stock counts, staff roles and sales reports. Supabase mode has automated tests for its SQL, but has not yet run against a live Supabase project.

Photos are free-licence stand-ins from Pexels, listed at `/creditos/`.
