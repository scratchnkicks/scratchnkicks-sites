/**
 * Lou's weekly Top 10 — rendered into picks/index.html at build time.
 * The served page does not need JavaScript to show the cards.
 *
 * To publish next week's list:
 * 1. Replace src/data/top10.json.
 *    Keep ranks 1–10 in order. Each pick needs name, asin, category, note,
 *    image, and alt (describe the illustration). Set "updated" to the
 *    visible date, e.g. "Dec 17, 2026". The heading becomes
 *    Lou's Top 10 — updated {updated}.
 * 2. Do not add prices, star ratings, review counts, or stock status.
 *    Those keys are rejected: price, rating, rating_seen_on_page,
 *    rating_count_seen, stars, reviews, review_count, stock, availability.
 * 3. Put the matching image in public/picks/img/ (~800px WebP, JPG, or PNG,
 *    under 200 KB). Point the pick's "image" field at that filename.
 * 4. Rebuild. Each card is emitted with an HTML comment (rank, name, ASIN)
 *    so the list is easy to spot in the built page.
 *
 * Shop links are always https://www.amazon.com/dp/{ASIN}?tag=scratchnkic02-20
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const IMAGE_LIMIT = 200 * 1024;

const FORBIDDEN_KEYS = new Set([
  "price",
  "prices",
  "rating",
  "rating_seen_on_page",
  "rating_count_seen",
  "stars",
  "reviews",
  "review_count",
  "stock",
  "availability",
]);

const BANNED_COPY = [
  /\$\s?\d/,
  /★|⭐|☆/,
  /\b\d(?:\.\d)?\s*\/\s*5\b/,
  /out of stock/i,
  /\bin stock\b/i,
];

function esc(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[ch]);
}

function fail(message) {
  throw new Error(`src/data/top10.json: ${message}`);
}

function assertClean(label, value) {
  for (const pattern of BANNED_COPY) {
    if (pattern.test(value)) fail(`${label} includes a price, rating, or stock claim`);
  }
}

function rejectForbidden(label, record) {
  for (const key of Object.keys(record)) {
    if (FORBIDDEN_KEYS.has(key)) {
      fail(`${label} has "${key}". Leave prices, ratings, and stock off this list.`);
    }
  }
}

export function loadTop10() {
  const file = path.join(root, "src/data/top10.json");
  let data;
  try {
    data = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (error) {
    fail(error instanceof Error ? error.message : "could not read the file");
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) fail("the file must be an object");
  rejectForbidden("the file", data);
  if (typeof data.updated !== "string" || !data.updated.trim()) fail("updated date is missing");
  if (typeof data.intro !== "string" || !data.intro.trim()) fail("intro is missing");
  assertClean("updated", data.updated);
  assertClean("intro", data.intro);
  if (!Array.isArray(data.picks) || data.picks.length !== 10) fail("picks must contain exactly 10 items");

  data.picks.forEach((pick, index) => {
    const label = `pick ${index + 1}`;
    if (!pick || typeof pick !== "object" || Array.isArray(pick)) fail(`${label} is not an object`);
    rejectForbidden(label, pick);
    if (pick.rank !== index + 1) fail(`${label} must have rank ${index + 1} and stay in rank order`);
    for (const field of ["name", "category", "note", "alt", "image"]) {
      if (typeof pick[field] !== "string" || !pick[field].trim()) fail(`${label} is missing ${field}`);
      assertClean(`${label} ${field}`, pick[field]);
    }
    if (pick.alt.trim().length < 20) fail(`${label} alt text should describe the illustration`);
    if (!/^[A-Z0-9]{10}$/.test(pick.asin)) fail(`${label} ASIN must be 10 letters or digits`);
    if (!/^[\w.-]+\.(webp|jpe?g|png)$/i.test(pick.image)) {
      fail(`${label} image must be a webp, jpg, or png filename`);
    }
    const imagePath = path.join(root, "public/picks/img", pick.image);
    if (!fs.existsSync(imagePath)) fail(`${label} image public/picks/img/${pick.image} is missing`);
    const bytes = fs.statSync(imagePath).size;
    if (bytes > IMAGE_LIMIT) {
      fail(`${label} image is ${bytes} bytes. Keep it under 200 KB.`);
    }
  });

  return data;
}

export function amazonUrl(asin) {
  return `https://www.amazon.com/dp/${asin}?tag=scratchnkic02-20`;
}

export function renderTop10Head(data = loadTop10()) {
  return `<h1>Lou's Top 10 — updated ${esc(data.updated)}</h1>\n<p class="lede">${esc(data.intro)}</p>`;
}

function commentLabel(pick) {
  const name = String(pick.name).replace(/--+/g, " - ").replace(/[<>]/g, "");
  return `<!-- rank ${pick.rank} · ${name} · ${pick.asin} -->`;
}

function renderCard(pick) {
  const rank = String(pick.rank).padStart(2, "0");
  const href = amazonUrl(pick.asin);
  return `${commentLabel(pick)}
<article class="top10-card" id="pick-${pick.rank}">
  <figure class="top10-figure">
    <img src="/picks/img/${esc(pick.image)}" alt="${esc(pick.alt)}" width="800" height="800" loading="lazy" decoding="async">
    <span class="top10-badge" aria-hidden="true">Illustration</span>
  </figure>
  <div class="top10-body">
    <p class="top10-rank"><span class="sr-only">Rank </span>${rank}</p>
    <h2>${esc(pick.name)}</h2>
    <p class="top10-cat">${esc(pick.category)}</p>
    <p class="top10-note">${esc(pick.note)}</p>
    <a class="btn btn-amazon" href="${esc(href)}" target="_blank" rel="sponsored noopener noreferrer">Shop on Amazon <span aria-hidden="true">↗</span><span class="sr-only"> (opens in a new tab)</span></a>
  </div>
</article>`;
}

export function renderTop10Cards(data = loadTop10()) {
  return `<div class="top10-grid">\n${data.picks.map(renderCard).join("\n")}\n</div>`;
}
