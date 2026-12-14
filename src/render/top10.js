/**
 * Lou's weekly Top 10 — rendered into picks/index.html at build time.
 * The served page does not need JavaScript to show the cards.
 *
 * To publish next week's list:
 * 1. Prepend the outgoing week to src/data/top10-archive.json (newest first).
 *    Copy its picks into a new weeks[] entry with an id like "2026-12-14"
 *    and a title like "Week of Dec 14, 2026". Leave older weeks in place.
 * 2. Replace src/data/top10.json.
 *    Keep ranks 1–10 in order. Each pick needs name, asin, category, note,
 *    image, and alt (describe the illustration). Set "updated" to the
 *    visible date, e.g. "Dec 21, 2026". The heading becomes
 *    Lou's Top 10 — updated {updated}.
 *    An ASIN may be an ISBN-10. Use those 10 characters as-is in /dp/.
 * 3. Do not add prices, star ratings, review counts, or stock status.
 *    Those keys are rejected: price, rating, rating_seen_on_page,
 *    rating_count_seen, stars, reviews, review_count, stock, availability.
 * 4. Put the matching image in public/picks/img/ (~800px WebP, JPG, or PNG,
 *    under 200 KB). Keep older week images; the archive still uses them.
 * 5. Rebuild. Current cards and archived rows are emitted with HTML comments
 *    so each list is easy to spot. Archive weeks render as collapsed
 *    <details> blocks and do not need JavaScript.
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

function fail(file, message) {
  throw new Error(`${file}: ${message}`);
}

function assertClean(file, label, value) {
  for (const pattern of BANNED_COPY) {
    if (pattern.test(value)) fail(file, `${label} includes a price, rating, or stock claim`);
  }
}

function rejectForbidden(file, label, record) {
  for (const key of Object.keys(record)) {
    if (FORBIDDEN_KEYS.has(key)) {
      fail(file, `${label} has "${key}". Leave prices, ratings, and stock off this list.`);
    }
  }
}

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(path.join(root, file), "utf8"));
  } catch (error) {
    fail(file, error instanceof Error ? error.message : "could not read the file");
  }
}

function validatePick(file, label, pick, index) {
  if (!pick || typeof pick !== "object" || Array.isArray(pick)) fail(file, `${label} is not an object`);
  rejectForbidden(file, label, pick);
  if (pick.rank !== index + 1) fail(file, `${label} must have rank ${index + 1} and stay in rank order`);
  for (const field of ["name", "category", "note", "alt", "image"]) {
    if (typeof pick[field] !== "string" || !pick[field].trim()) fail(file, `${label} is missing ${field}`);
    assertClean(file, `${label} ${field}`, pick[field]);
  }
  if (pick.alt.trim().length < 20) fail(file, `${label} alt text should describe the illustration`);
  if (!/^[A-Z0-9]{10}$/.test(pick.asin)) fail(file, `${label} ASIN must be 10 letters or digits`);
  if (!/^[\w.-]+\.(webp|jpe?g|png)$/i.test(pick.image)) {
    fail(file, `${label} image must be a webp, jpg, or png filename`);
  }
  const imagePath = path.join(root, "public/picks/img", pick.image);
  if (!fs.existsSync(imagePath)) fail(file, `${label} image public/picks/img/${pick.image} is missing`);
  const bytes = fs.statSync(imagePath).size;
  if (bytes > IMAGE_LIMIT) fail(file, `${label} image is ${bytes} bytes. Keep it under 200 KB.`);
}

export function loadTop10() {
  const file = "src/data/top10.json";
  const data = readJson(file);
  if (!data || typeof data !== "object" || Array.isArray(data)) fail(file, "the file must be an object");
  rejectForbidden(file, "the file", data);
  if (typeof data.updated !== "string" || !data.updated.trim()) fail(file, "updated date is missing");
  if (typeof data.intro !== "string" || !data.intro.trim()) fail(file, "intro is missing");
  assertClean(file, "updated", data.updated);
  assertClean(file, "intro", data.intro);
  if (!Array.isArray(data.picks) || data.picks.length !== 10) fail(file, "picks must contain exactly 10 items");
  data.picks.forEach((pick, index) => validatePick(file, `pick ${index + 1}`, pick, index));
  return data;
}

export function loadTop10Archive() {
  const file = "src/data/top10-archive.json";
  const data = readJson(file);
  if (!data || typeof data !== "object" || !Array.isArray(data.weeks) || data.weeks.length === 0) {
    fail(file, "weeks must list past lists, newest first");
  }
  rejectForbidden(file, "the file", data);
  const ids = new Set();
  data.weeks.forEach((week, weekIndex) => {
    const label = `week ${weekIndex + 1}`;
    if (!week || typeof week !== "object" || Array.isArray(week)) fail(file, `${label} is not an object`);
    rejectForbidden(file, label, week);
    if (typeof week.id !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(week.id)) {
      fail(file, `${label} id must look like 2026-12-10`);
    }
    if (ids.has(week.id)) fail(file, `${label} repeats id ${week.id}`);
    ids.add(week.id);
    if (typeof week.title !== "string" || !week.title.trim()) fail(file, `${label} title is missing`);
    assertClean(file, `${label} title`, week.title);
    if (!Array.isArray(week.picks) || week.picks.length !== 10) fail(file, `${label} must contain exactly 10 picks`);
    week.picks.forEach((pick, index) => validatePick(file, `${label} pick ${index + 1}`, pick, index));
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

function renderArchiveRow(weekId, pick) {
  const href = amazonUrl(pick.asin);
  const name = String(pick.name).replace(/--+/g, " - ").replace(/[<>]/g, "");
  return `<!-- archive ${weekId} · rank ${pick.rank} · ${name} · ${pick.asin} -->
<li class="top10-archive-item">
  <figure class="top10-thumb">
    <img src="/picks/img/${esc(pick.image)}" alt="${esc(pick.alt)}" width="160" height="160" loading="lazy" decoding="async">
    <span class="top10-badge" aria-hidden="true">Illustration</span>
  </figure>
  <div class="top10-archive-copy">
    <h3>${esc(pick.name)}</h3>
    <p class="top10-cat">${esc(pick.category)}</p>
    <a class="btn btn-amazon" href="${esc(href)}" target="_blank" rel="sponsored noopener noreferrer">Shop on Amazon <span aria-hidden="true">↗</span><span class="sr-only"> (opens in a new tab)</span></a>
  </div>
</li>`;
}

export function renderTop10Archive(data = loadTop10Archive()) {
  const weeks = data.weeks
    .map((week) => `<details class="top10-week" id="archive-${esc(week.id)}">
  <summary>${esc(week.title)}</summary>
  <ul class="top10-archive-list">
${week.picks.map((pick) => renderArchiveRow(week.id, pick)).join("\n")}
  </ul>
</details>`)
    .join("\n");
  return `<section class="top10-archive" aria-labelledby="previous-top10s">
  <h2 id="previous-top10s">Previous Top 10s</h2>
  ${weeks}
</section>`;
}
