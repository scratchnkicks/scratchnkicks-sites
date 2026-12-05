# Scratch N Kicks

Static brand site for **Scratch N Kicks LLC** (`scratchnkicks.com`), owned by Luis Jimenez (Lou).

The site is a brand hub and a router to the live marketplaces. It does **not** sell one-of-a-kind inventory itself. There is no cart, no checkout, and no Buy Now button for the rack. Every pair, hat, and vintage piece is 1-of-1, so shoppers buy it on the store where the listing is still up.

Gear pages are Amazon Associates lists for three lanes:

- Scratch N Kicks picks — sneaker care and reseller essentials
- Fishing With Lou — NJ surf and jetty
- LJ Pool Life — pool and billiards

## Pages

| Page | File |
| --- | --- |
| Home | `index.html` |
| Shop live stores | `shop.html` |
| Gear & picks hub | `gear.html` |
| Scratch N Kicks picks | `gear-reselling.html` |
| Fishing With Lou | `fishing-with-lou.html` |
| LJ Pool Life | `lj-pool-life.html` |
| About, contact, disclosure | `about.html` |
| Work with me | `work-with-me.html` |

Direct links for video descriptions:

- `https://scratchnkicks.com/gear-reselling.html`
- `https://scratchnkicks.com/fishing-with-lou.html`
- `https://scratchnkicks.com/lj-pool-life.html`
- `https://scratchnkicks.com/work-with-me.html`

## Run it locally

```bash
npm install
npm run dev
```

Open `http://127.0.0.1:4721`.

Production build:

```bash
npm run build
npm run check
npm run preview
```

`npm run build` writes the hostable site to `dist/`. `npm run check` fails if a page, store link, or disclosure goes missing, or if a price, star rating, review count, or stock badge shows up.

## Amazon Associates links

All 33 gear links live in `src/data/affiliate-picks.js`. Each one is a live `https://www.amazon.com/dp/ASIN?tag=scratchnkic02-20` URL. The button reads **Check Price on Amazon**, opens in a new tab, and uses `rel="nofollow sponsored noopener noreferrer"`.

To swap one product, replace that card's `name`, `blurb`, and `url` with the new SiteStripe link. Leave the quotes. Do not add prices, star ratings, review counts, or In Stock badges. Amazon's Operating Agreement only allows those when they come from the Product Advertising API. This site never shows them. The price lives on Amazon.

## Store URLs

Edit `src/data/stores.json`. The home strip, the shop page, and the footer all read from that file.

| Store | Handle on the site | URL |
| --- | --- | --- |
| eBay | `@scratchnkicks` | `https://www.ebay.com/usr/scratchnkicks` |
| Poshmark | `@scratchnkicks` | `https://poshmark.com/closet/scratchnkicks` |
| Mercari | `Scratch N Kicks` | `https://www.mercari.com/u/scratchnkicks/` |
| Depop | `@scratchnkick` | `https://www.depop.com/scratchnkick/` |

**Double-check the Mercari profile URL before you launch.** The site shows the profile name **Scratch N Kicks**. Confirm that `https://www.mercari.com/u/scratchnkicks/` is the live profile, and if Mercari uses a different slug, change it in `src/data/stores.json` only.

Depop is `@scratchnkick` with **no final s**, and that page is fashion and apparel, not electronics.

## Logo

The header and footer use `public/images/scratch-n-kicks-logo.png`. The home hero uses the same file, larger. Favicon is `public/favicon-64.png` and the Apple touch icon is `public/apple-touch-icon.png`. Replace those files to swap the mark. Keep the black background, or a transparent one, so it sits cleanly on the black bar.

## Contact form

The form on `about.html` opens the visitor's email app to `luis@scratchnkicks.com`. Nothing is stored on the site.

To deliver messages without an email app, create a form at [Formspree](https://formspree.io), then in `about.html`:

- set the form `action` to your Formspree endpoint
- add `data-provider="formspree"` on the `<form>`

## Deploy

`vite.config.js` sets `base: '/'` so asset URLs are root-absolute. That matches the custom domain `scratchnkicks.com`. `public/CNAME` is copied to `dist/CNAME`.

### GitHub Pages

The workflow `.github/workflows/deploy-pages.yml` runs `npm ci && npm run build` on every push to `main` and deploys `./dist`. In the repository settings, set Pages to **GitHub Actions**, then add the custom domain `scratchnkicks.com`. DNS should point the apex domain at GitHub Pages.

Internal links use real files (`shop.html`, `fishing-with-lou.html`).

### Cloudflare Pages

Build command: `npm run build`. Output directory: `dist`. No environment variables. Custom domain: `scratchnkicks.com`.

## What this site will not do

- No shopping cart
- No on-site checkout
- No Buy Now or Add to Cart for one-off inventory
- No hardcoded Amazon prices, stars, review counts, or stock badges

If Amazon's review asks for a mailing address, add it to the footer (`src/partials/footer.html`) and the privacy section on `about.html`. Don't invent one.
