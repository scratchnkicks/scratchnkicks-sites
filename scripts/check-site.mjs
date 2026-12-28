import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { collections } from "../src/data/affiliate-picks.js";
import { isAmazonUrl, renderAmazonButton, renderPicks } from "../src/js/render-picks.js";
import { amazonUrl, loadTop10, loadTop10Archive } from "../src/render/top10.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
const errors = [];

function fail(message) {
  errors.push(message);
}

const DISCLOSURE = "As an Amazon Associate I earn from qualifying purchases.";
const GA_ID = "G-R2KXCT1S3B";
const GA_SENTENCE = "This site uses Google Analytics to understand visits in aggregate.";
const pages = [
  "index.html",
  "shop.html",
  "gear.html",
  "gear-reselling.html",
  "fishing-with-lou.html",
  "lj-pool-life.html",
  "about.html",
  "work-with-me.html",
  "picks/index.html",
  "404.html",
];
const bannerPages = ["gear.html", "gear-reselling.html", "fishing-with-lou.html", "lj-pool-life.html", "picks/index.html"];

if (!fs.existsSync(dist)) {
  console.error("dist/ is missing. Run npm run build first.");
  process.exit(1);
}

const cnamePath = path.join(dist, "CNAME");
if (!fs.existsSync(cnamePath) || fs.readFileSync(cnamePath, "utf8").trim() !== "scratchnkicks.com") {
  console.error("dist/CNAME must contain exactly scratchnkicks.com");
  process.exit(1);
}
if (!fs.existsSync(path.join(dist, ".nojekyll"))) {
  console.error("dist/.nojekyll is missing");
  process.exit(1);
}

const html = new Map();
for (const page of pages) {
  const file = path.join(dist, page);
  if (!fs.existsSync(file)) {
    fail(`Missing built page ${page}`);
    continue;
  }
  html.set(page, fs.readFileSync(file, "utf8"));
}

const banned = [
  /add to cart/i,
  /buy now/i,
  /\$\s?\d/,
  /★|⭐|☆/,
  /\b\d(?:\.\d)?\s*\/\s*5\b/,
  /out of stock/i,
  /\bin stock\b/i,
];

for (const [page, source] of html) {
  if (source.includes("<!--PARTIAL") || source.includes("{{")) {
    fail(`${page} still has an unreplaced template token`);
  }
  if (!source.includes(DISCLOSURE)) {
    fail(`${page} is missing the Amazon Associates disclosure`);
  }
  if (!source.includes("© 2026 Scratch N Kicks LLC")) {
    fail(`${page} is missing the 2026 copyright`);
  }
  if (!source.includes("luis@scratchnkicks.com")) {
    fail(`${page} is missing the contact email`);
  }
  for (const pattern of banned) {
    if (pattern.test(source)) fail(`${page} contains banned commerce copy (${pattern})`);
  }
  const ids = new Set();
  for (const match of source.matchAll(/\sid="([^"]+)"/g)) {
    if (ids.has(match[1])) fail(`${page} has a duplicate id: ${match[1]}`);
    ids.add(match[1]);
  }
}

for (const page of bannerPages) {
  const source = html.get(page);
  if (!source) continue;
  const count = source.split(DISCLOSURE).length - 1;
  if (count < 2) fail(`${page} should show the disclosure in the banner and the footer`);
  if (!source.includes('class="disclosure"')) fail(`${page} is missing the disclosure banner`);
}

const shop = html.get("shop.html") || "";
for (const phrase of [
  "Browse live listings on your favorite app.",
  "Verified 1-of-1 availability, no backorders.",
  "Fast shipping with 1-day handling.",
  "https://www.ebay.com/usr/scratchnkicks",
  "https://poshmark.com/closet/scratchnkicks",
  "https://www.mercari.com/u/scratchnkicks/",
  "https://www.depop.com/scratchnkick/",
]) {
  if (!shop.includes(phrase)) fail(`shop.html is missing: ${phrase}`);
}
if (shop.includes("scratchnkicks/") && shop.includes("depop.com/scratchnkicks")) {
  fail("Depop URL must not use scratchnkicks");
}
if (!shop.includes("Best Offer")) fail("shop.html should mention Best Offer");
if (!/not electronics/i.test(shop)) fail("shop.html should say Depop is not electronics");

const home = html.get("index.html") || "";
if (!home.includes("Shop Live Stores")) fail("Home is missing the Shop Live Stores CTA");
if (!home.includes("Gear &amp; Picks") && !home.includes("Gear & Picks")) {
  fail("Home is missing the Gear & Picks CTA");
}
for (const target of ["./shop.html", "./gear.html", "./gear-reselling.html", "./fishing-with-lou.html", "./lj-pool-life.html"]) {
  if (!home.includes(target)) fail(`Home is missing a link to ${target}`);
}

const about = html.get("about.html") || "";
if (!about.includes('id="disclosure"')) fail("about.html is missing #disclosure");
if (!about.includes('id="contact"')) fail("about.html is missing #contact");
if (!about.includes("mailto:luis@scratchnkicks.com")) fail("about.html is missing the mailto link");
const privacyHeading = about.indexOf("<h3>Privacy</h3>");
const affiliateHeading = about.indexOf("<h3>Affiliate disclosure</h3>");
const gaSentenceAt = about.indexOf(GA_SENTENCE);
if (affiliateHeading < 0 || privacyHeading < affiliateHeading || gaSentenceAt < privacyHeading) {
  fail("about.html Google Analytics sentence must sit in the Privacy part of #disclosure");
}
if (!about.includes(`href="https://tools.google.com/dlpage/gaoptout"`)) {
  fail("about.html privacy section is missing the Google Analytics opt-out link");
}
const affiliateBlock = about.slice(affiliateHeading, privacyHeading);
if (!affiliateBlock.includes(DISCLOSURE) || affiliateBlock.includes("Google Analytics")) {
  fail("about.html Amazon Associates disclosure must stay unchanged");
}

const work = html.get("work-with-me.html") || "";
if (!work.includes('href="mailto:luis@scratchnkicks.com?subject=Brand%20Partnership"')) {
  fail("work-with-me.html is missing the Brand Partnership mailto");
}
if (work.includes("[followers]") || work.includes("placeholder-flag") || work.includes(">Placeholder<")) {
  fail("work-with-me.html still shows an audience placeholder");
}
for (const phrase of [
  "A bracket means",
  "Read from the public",
  "Nothing is stored on this site.",
]) {
  if (work.includes(phrase)) fail(`work-with-me.html still shows internal copy: ${phrase}`);
}
if (!work.includes("5,800+")) fail("work-with-me.html is missing the 5,800+ audience total");
if (work.includes("4,500+")) fail("work-with-me.html still shows the old 4,500+ total");
if (!work.includes("3,373")) fail("work-with-me.html is missing the Fishing With Lou TikTok follower count");
if (!work.includes("1,271")) fail("work-with-me.html is missing the LJ Pool Life TikTok follower count");
const fishingTikTok = work.indexOf("https://www.tiktok.com/@fishing.with.lou");
const poolTikTok = work.indexOf("https://www.tiktok.com/@ljpoollife");
const firstYouTube = work.indexOf("https://www.youtube.com/@ScratchNKicks");
if (fishingTikTok < 0 || poolTikTok < 0 || firstYouTube < 0 || !(fishingTikTok < poolTikTok && poolTikTok < firstYouTube)) {
  fail("Audience cards should lead with Fishing With Lou TikTok, then LJ Pool Life TikTok");
}
if (!work.includes('class="nav-link is-active" href="./work-with-me.html" aria-current="page"')) {
  fail("Work With Me nav item is not marked current on its own page");
}
for (const url of [
  "https://www.youtube.com/@ScratchNKicks",
  "https://www.youtube.com/@FishingWithLou",
  "https://www.youtube.com/@LJPoolLife",
  "https://www.instagram.com/scratchnkicks/",
  "https://www.tiktok.com/@scratchnkicks",
  "https://www.tiktok.com/@fishing.with.lou",
  "https://www.tiktok.com/@ljpoollife",
]) {
  if (!work.includes(url)) fail(`work-with-me.html is missing ${url}`);
}
for (const [page, source] of html) {
  const hits = (source.match(/href="(?:\.\.\/|\.\/)work-with-me\.html"/g) || []).length;
  if (hits < 2) fail(`${page} should link to Work With Me from the nav and the footer`);
  if (page !== "work-with-me.html" && source.includes('class="nav-link is-active" href="./work-with-me.html"')) {
    fail(`${page} marks Work With Me as the current page`);
  }
  const top10Links = (source.match(/href="(?:\.\.\/|\.\/)picks\/"/g) || []).length;
  if (top10Links < 2) fail(`${page} should link to Top 10 from the nav and the footer`);
  if (page !== "picks/index.html" && source.includes('href="./picks/" aria-current="page"')) {
    fail(`${page} marks Top 10 as the current page`);
  }
}

function resolveHref(fromPage, href) {
  if (
    href.startsWith("mailto:") ||
    href.startsWith("tel:") ||
    href.startsWith("https:") ||
    href.startsWith("http:") ||
    href.startsWith("data:")
  ) {
    return null;
  }
  const [pathPart, hash] = href.split("#");
  let resolved;
  if (pathPart === "") {
    resolved = path.normalize(path.join(dist, fromPage));
  } else if (pathPart.startsWith("/")) {
    resolved = path.normalize(path.join(dist, pathPart.slice(1)));
  } else {
    const baseDir = path.dirname(path.join(dist, fromPage));
    resolved = path.normalize(path.resolve(baseDir, pathPart));
  }
  if (pathPart.endsWith("/")) resolved = path.join(resolved, "index.html");
  return { resolved, hash: hash || "" };
}

for (const [page, source] of html) {
  const attrs = [...source.matchAll(/\s(?:href|src)="([^"]+)"/g)].map((match) => match[1]);
  for (const href of attrs) {
    if (href.startsWith("/src/")) fail(`${page} still points at dev source ${href}`);
    const target = resolveHref(page, href);
    if (!target) continue;
    if (!target.resolved.startsWith(dist)) {
      fail(`${page} has a link that escapes the site: ${href}`);
      continue;
    }
    const looksLikeFile = path.extname(target.resolved) !== "";
    if (looksLikeFile && !fs.existsSync(target.resolved)) {
      fail(`${page} links to missing file ${href}`);
      continue;
    }
    if (target.hash) {
      const host = fs.existsSync(target.resolved) ? fs.readFileSync(target.resolved, "utf8") : "";
      if (!host.includes(`id="${target.hash}"`)) {
        fail(`${page} links to #${target.hash} but that id is missing`);
      }
    }
  }
}

const live = renderAmazonButton("https://www.amazon.com/dp/B00TEST?tag=example-20");
if (!live.includes('rel="nofollow sponsored noopener noreferrer"')) fail("Live Amazon button is missing the required rel");
if (!live.includes('target="_blank"')) fail("Live Amazon button is missing target=_blank");
if (!live.includes("Check Price on Amazon")) fail("Live Amazon button has the wrong label");
const pending = renderAmazonButton("AMAZON_SITESTRIPE_URL_HERE");
if (pending.includes("href=")) fail("Placeholder button must not have an href");
if (pending.includes("AMAZON_SITESTRIPE_URL_HERE")) fail("Placeholder URL leaked into the button");
if (isAmazonUrl("http://www.amazon.com/dp/x")) fail("Non-https Amazon URLs must stay inactive");
if (isAmazonUrl("javascript:alert(1)")) fail("javascript URLs must stay inactive");
if (!isAmazonUrl("https://amzn.to/example")) fail("amzn.to links should be accepted");

const requiredCopy = [
  ["reselling", ["Jason Markk", "Shacke", "ForceField", "Rollo", "MUNBYN", "Clemate"]],
  ["fishing", ["Penn Battalion", "Spinfisher", "Seaguar", "KINGFISHER", "Cordell", "Spro Prime"]],
  ["pool", ["NAVIGATOR Premium", "Navigator Japan Blue Impact", "Radial", "3/8-10", "Uni-Loc", "Cuetec"]],
];
const liveUrl = /^https:\/\/www\.amazon\.com\/dp\/[A-Z0-9]{10}\?tag=scratchnkic02-20$/;
const draftNotice = "switched on one link at a time";

let itemCount = 0;
for (const [key, collection] of Object.entries(collections)) {
  const root = { dataset: { picks: key, code: "T" }, innerHTML: "" };
  renderPicks(root);
  if (root.innerHTML.includes("AMAZON_SITESTRIPE_URL_HERE") || root.innerHTML.includes(draftNotice)) {
    fail(`${key} still renders a placeholder or the draft notice`);
  }
  if (!root.innerHTML.includes(DISCLOSURE)) fail(`${key} picks did not repeat the disclosure`);
  const buttons = root.innerHTML.match(/Check Price on Amazon/g) || [];
  for (const group of collection.groups) {
    for (const item of group.items) {
      itemCount += 1;
      if (!liveUrl.test(item.url) || !isAmazonUrl(item.url)) {
        fail(`${item.name} is missing a tagged Amazon URL`);
      }
      if (!root.innerHTML.includes(item.url)) fail(`${item.name} URL was not rendered`);
      const blob = `${item.name} ${item.blurb} ${item.note || ""}`;
      if (/\$\s?\d|\bstars?\b|in stock|review count/i.test(blob)) {
        fail(`${item.name} includes a price, rating, or stock claim`);
      }
    }
  }
  const renderedButtons = root.innerHTML.match(/rel="nofollow sponsored noopener noreferrer"/g) || [];
  if (renderedButtons.length !== buttons.length || buttons.length === 0) {
    fail(`${key} buttons are missing the Associates rel`);
  }
  if (!root.innerHTML.includes('target="_blank"')) fail(`${key} buttons are missing target=_blank`);
  const expected = requiredCopy.find(([name]) => name === key);
  for (const phrase of expected[1]) {
    if (!root.innerHTML.includes(phrase)) fail(`${key} picks are missing "${phrase}"`);
  }
}

if (!JSON.stringify(collections.pool).includes("Radial, 3/8-10, and Uni-Loc")) {
  fail("Joint protectors are missing the Radial, 3/8-10, and Uni-Loc note");
}

if (itemCount !== 33) fail(`Expected 33 gear picks, found ${itemCount}`);

const weekly = loadTop10();
const archive = loadTop10Archive();
const picksPage = html.get("picks/index.html") || "";
const heading = `Lou's Top 10 — updated ${weekly.updated}`;
if (!picksPage.includes(heading) && !picksPage.includes(heading.replace("'", "&#39;"))) {
  fail("picks page is missing the Lou's Top 10 heading");
}
if (weekly.updated !== "Dec 28, 2026") fail("current Top 10 date should be Dec 28, 2026");
if (!picksPage.includes("denim care and reselling.")) {
  fail("picks page is missing the intro line");
}
if (!picksPage.includes("<title>Lou's Top 10 · Scratch N Kicks</title>")) {
  fail("picks page title is missing");
}
if (!picksPage.includes('name="description" content="Lou\'s Top 10, updated Dec 28, 2026.')) {
  fail("picks page meta description is missing");
}
if (!picksPage.includes('class="nav-link is-active" href="../picks/" aria-current="page"')) {
  fail("Top 10 nav item is not marked current on its own page");
}
if (picksPage.includes('href="../index.html" aria-current="page"') || picksPage.includes('href="./shop.html"')) {
  fail("picks page header links do not account for the /picks/ directory");
}
const archivedPicks = archive.weeks.flatMap((week) => week.picks);
const shopButtons = picksPage.match(/Shop on Amazon/g) || [];
const sponsored = picksPage.match(/rel="sponsored noopener noreferrer"/g) || [];
const blanks = picksPage.match(/target="_blank"/g) || [];
const expectedButtons = weekly.picks.length + archivedPicks.length;
if (shopButtons.length !== expectedButtons) {
  fail(`Expected ${expectedButtons} Shop on Amazon buttons, found ${shopButtons.length}`);
}
if (sponsored.length !== expectedButtons) fail("Each Top 10 button needs rel=\"sponsored noopener noreferrer\"");
if ((picksPage.match(/>Illustration</g) || []).length !== expectedButtons) {
  fail("Each current and archived pick needs an Illustration label");
}
if ((picksPage.match(/loading="lazy"/g) || []).length !== expectedButtons) {
  fail("Each Top 10 image should lazy-load");
}
const archiveAt = picksPage.indexOf('id="previous-top10s"');
if (archiveAt < 0 || picksPage.indexOf('class="top10-grid"') > archiveAt) {
  fail("Previous Top 10s should sit below the current list");
}
if (!picksPage.includes("<h2 id=\"previous-top10s\">Previous Top 10s</h2>")) {
  fail("picks page is missing the Previous Top 10s heading");
}
if (!picksPage.includes('<details class="top10-week"')) fail("archive weeks should use a details block");
if (/<details class="top10-week"[^>]*\sopen[\s>]/.test(picksPage)) {
  fail("archive weeks should start collapsed");
}
if (!archive.weeks.some((week) => week.title === "Week of Dec 21, 2026" && week.id === "2026-12-21")) {
  fail("week of Dec 21, 2026 is missing from the archive");
}
if (!picksPage.includes("Week of Dec 21, 2026")) fail("archive summary is missing Week of Dec 21, 2026");
if (!archive.weeks.some((week) => week.title === "Week of Dec 14, 2026" && week.id === "2026-12-14")) {
  fail("week of Dec 14, 2026 is missing from the archive");
}
if (!picksPage.includes("Week of Dec 14, 2026")) fail("archive summary is missing Week of Dec 14, 2026");
if (!archive.weeks.some((week) => week.title === "Week of Dec 10, 2026" && week.id === "2026-12-10")) {
  fail("week of Dec 10, 2026 is missing from the archive");
}
if (!picksPage.includes("Week of Dec 10, 2026")) fail("archive summary is missing Week of Dec 10, 2026");
if (archive.weeks[0]?.id !== "2026-12-21" || archive.weeks[1]?.id !== "2026-12-14" || archive.weeks[2]?.id !== "2026-12-10") {
  fail("archive weeks should list Week of Dec 21, 2026 first, then Week of Dec 14, 2026, then Week of Dec 10, 2026");
}
let cursor = -1;
for (const pick of weekly.picks) {
  const url = amazonUrl(pick.asin);
  if (!picksPage.includes(url)) fail(`${pick.name} is missing ${url}`);
  if (!picksPage.includes(`src="/picks/img/${pick.image}"`)) fail(`${pick.name} image was not rendered`);
  if (!picksPage.includes(`alt="${pick.alt.replace(/"/g, "&quot;")}"`) && !picksPage.includes(pick.alt)) {
    fail(`${pick.name} alt text was not rendered`);
  }
  const at = picksPage.indexOf(pick.name);
  if (at < 0 || at > archiveAt || at < cursor) fail(`${pick.name} is missing, out of rank order, or below the archive`);
  cursor = at;
  const imageFile = path.join(dist, "picks/img", pick.image);
  if (!fs.existsSync(imageFile)) fail(`dist is missing ${pick.image}`);
  else if (fs.statSync(imageFile).size > 200 * 1024) fail(`${pick.image} is over 200 KB in dist`);
}
let archiveCursor = archiveAt;
for (const week of archive.weeks) {
  const summaryAt = picksPage.indexOf(week.title, archiveCursor);
  if (summaryAt < 0) fail(`${week.title} was not rendered`);
  archiveCursor = summaryAt;
  for (const pick of week.picks) {
    const url = amazonUrl(pick.asin);
    const at = picksPage.indexOf(pick.name, archiveCursor);
    if (at < 0) fail(`${week.title} is missing ${pick.name}`);
    if (!picksPage.includes(url)) fail(`${pick.name} is missing ${url}`);
    archiveCursor = at;
    const imageFile = path.join(dist, "picks/img", pick.image);
    if (!fs.existsSync(imageFile)) fail(`dist is missing archived ${pick.image}`);
  }
}
if (blanks.length < 10) fail("Top 10 buttons are missing target=_blank");
if (picksPage.includes("rating_seen") || picksPage.includes("rating_count")) {
  fail("picks page leaked rating fields from the weekly data");
}

function collectHtml(dir, prefix = "", skipSocial = false) {
  if (!fs.existsSync(dir)) return [];
  const found = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      if (skipSocial && prefix === "" && entry.name === "social") continue;
      found.push(...collectHtml(path.join(dir, entry.name), rel, skipSocial));
    } else if (entry.isFile() && entry.name.endsWith(".html")) {
      found.push(rel);
    }
  }
  return found.sort();
}

const builtHtml = collectHtml(dist, "", true);
if (!builtHtml.length) fail("No built HTML pages found in dist/");
for (const page of pages) {
  if (!builtHtml.includes(page)) fail(`${page} is missing from the built HTML pages`);
}
const gaTagged = [];
for (const page of builtHtml) {
  const source = html.get(page) ?? fs.readFileSync(path.join(dist, page), "utf8");
  const headEnd = source.toLowerCase().indexOf("</head>");
  const head = headEnd === -1 ? "" : source.slice(0, headEnd);
  if (!head.includes(GA_ID) || !head.includes(`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`)) {
    fail(`${page} is missing ${GA_ID} in <head>`);
    continue;
  }
  gaTagged.push(page);
}
for (const page of collectHtml(path.join(dist, "social"))) {
  const source = fs.readFileSync(path.join(dist, "social", page), "utf8");
  if (source.includes(GA_ID)) fail(`dist/social/${page} must not include ${GA_ID}`);
}

if (errors.length) {
  console.error(`\n${errors.length} check(s) failed:\n`);
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log(`Site check passed (${pages.length} pages, ${itemCount} gear picks).`);
console.log(`GA4 ${GA_ID} is in the <head> of ${gaTagged.length} built HTML pages:`);
for (const page of gaTagged) console.log(`- ${page}`);
