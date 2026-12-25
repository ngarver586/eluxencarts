# Eluxen Carts website (eluxencarts.com)

Nick Garver's golf cart business in Ponte Vedra, FL: pre-owned cart sales, custom builds, and at-home maintenance, detailing and repair. This repo is the public website.

## How the site works

- Plain static HTML, CSS and JS. No framework, no build step for the pages themselves.
- Served by GitHub Pages from `main`, custom domain via `CNAME`. Anything pushed to `main` is live within about a minute (browsers may cache up to 10 minutes).
- `claude/*` branches are for work in progress. Nick reviews screenshots before design changes go to `main`.

### Pages

| Path | What it is |
|---|---|
| `index.html` + `app.js` + `styles.css` + `home.css` | Home: hero, inventory teaser, Google reviews, upgrades, service, sell band, FAQ, contact form |
| `inventory/` | Full inventory grid with filters; also the template every cart page is built from |
| `carts/<id>/` | One page per cart, **generated** (see below). Never edit by hand |
| `service/`, `maintenance/`, `detailing/`, `batteries/`, `lights/` | Service pages with posted prices; `pages.js` is shared by the thin landing pages |
| `golf-cart-repair/`, `golf-cart-service-st-augustine/` | Local search pages: repair by symptom, and St. Augustine pricing |
| `sell/` | Sell, trade in or consign form |
| `build/` | Custom build questionnaire with a running estimate (`build/build.js` holds the price ranges) |
| `book/`, `review/` | Redirects: Square Appointments booking, and the Google "write a review" form |
| `404.html` | Not-found page |

### Data and automation

- **Inventory**: `inventory.js` (`window.INVENTORY`). The schema is in the comment at the top of the file. Leave a field out rather than guessing. Sold carts: set `status: "sold"`; they move to a "Recently sold" row.
- **Cart pages**: `scripts/build-cart-pages.mjs` builds `carts/<id>/index.html`, a 1200x630 share image in `images/share/`, and the sitemap's cart entries. GitHub Action `.github/workflows/cart-pages.yml` runs it on every push to `main` that touches `inventory.js`, `inventory/index.html`, `images/carts/**` or the script, and commits the output. To run locally: `npm i --no-save sharp && node scripts/build-cart-pages.mjs`.
- **Google reviews**: `scripts/fetch-reviews.mjs` writes `reviews.json` (rating, count, up to 5 reviews from the Places API). `.github/workflows/google-reviews.yml` runs it daily at about 6:17 AM Eastern using the `GOOGLE_PLACES_KEY` repository secret, and commits when anything changed. The home page shows up to four; the section hides itself if `reviews.json` is empty.
- **Forms**: contact, service, sell and build forms post to Formspree form `xaenbayy`. Formspree validates any field named `email`, so never send a blank or placeholder email field (that bug once silently dropped every phone-only build request).
- **Leads**: `lead.js` loads on every main page. It adds `Lead source` (ad, campaign or referrer, plus landing page) to every form, fills Google rating badges (`data-rating`) and review grids (`data-reviews`), and sends the short `.quick-form` quote forms.
- **Diagnostic fee**: the $99 is credited only toward battery repairs. Other diagnostics are billed on their own.
- **Booking**: Square Appointments link (see `book/index.html`).
- **Analytics**: Google Ads tag `AW-18531936305` in every page head. Google Analytics `G-4WKJFMSK8M` and Meta pixel `579400522228542` (shared with cartfol.io) load from `lead.js`, which sends call, text, book and form events through `window.trackLead(kind)`. Never put names, phones, emails or form text in those events. Update `/privacy/` whenever tracking changes.
- **SEO**: every main page has a canonical tag, Ponte Vedra-first title (60 characters max) and description (155 max), Open Graph and Twitter tags, and `AutoDealer`/`AutoRepair` business JSON-LD with `@id` `https://eluxencarts.com/#business`. Cart pages add `Product` JSON-LD. `sitemap.xml` lists main pages by hand and cart pages between the `carts:start`/`carts:end` markers (generated). The cart builder strips the inventory template's canonical and preview tags; keep it that way, or every cart page will claim to be a copy of `/inventory/`.

## Business facts (use only these; do not invent claims)

- Phone/text (904) 395-5452, hello@eluxencarts.com. By appointment, 7 days a week.
- Location: Ponte Vedra, FL. Lead with Ponte Vedra; Nocatee is the planned community (mostly in Ponte Vedra, partly Jacksonville) and stays as a neighborhood/search term.
- Free delivery and walkthrough: Nocatee, Ponte Vedra, St. Johns, St. Augustine, Jacksonville. Elsewhere $3/mile in Florida and Georgia.
- Same-day maintenance and detailing in Nocatee when booked by 9 AM; next available day elsewhere.
- Prices live on the pages themselves (service, maintenance, detailing, batteries, lights, home upgrades list, `build/build.js`). When a price changes, grep every page and `build/build.js` for the old number.
- Afterpay: 4 interest-free payments up to $2,000; monthly on invoices $400 to $4,000 for qualified customers. Carts over $4,000 are over the limit.
- Speed: up to 25 mph only; untitled carts above 20 mph need a signed acknowledgment (Florida LSV rules). Carts are sold as golf carts; on-road compliance is the buyer's responsibility.
- No financing claims beyond Afterpay. Ask Nick before adding any new claim.

## Brand and voice

- Colors: navy `#0e2a47`, green `#17804f`, sand `#f6f2ea`. Headings Barlow Condensed (uppercase), body Inter. Nick tried a modern sans-serif redesign and prefers this look; do not change fonts.
- Logo: bolt-arm "E" badge, navy with green bolt and rim. Files in `images/brand/` (full color, reverse, one-color black/white).
- Copy: plain, specific, first person plural ("we"). No em dashes, no hype lines, no emoji in UI, no fake urgency.
- Photos: WebP, up to 1400px wide, quality 0.8, named `images/carts/<model>-<year>[-view].webp`. Nick's own photos beat stock or AI images; the hero and upgrade photos are AI-looking and are candidates to replace.

## Working rules

- Preview before shipping design changes: serve with `python3 -m http.server`, screenshot with Playwright at 1440px and 390px, check for console errors and no sideways scroll on mobile, send Nick the screenshots.
- Copy, price and data fixes Nick asks for can ship straight to `main`.
- Never commit secrets. The Places key lives only in GitHub repository secrets.
- After pushing, confirm the change on the live site, not just in git.

## Related

- Cart Reports live on cartfol.io (separate repo `ngarver586/cartfolio`, Next.js on Vercel). Listing `reportUrl` fields link there.
