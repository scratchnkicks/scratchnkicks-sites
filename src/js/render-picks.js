import { collections, PLACEHOLDER_URL } from "../data/affiliate-picks.js";

function esc(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[ch]);
}

export function isAmazonUrl(url) {
  if (typeof url !== "string" || url === PLACEHOLDER_URL || /\s/.test(url)) return false;
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  if (parsed.protocol !== "https:") return false;
  const host = parsed.hostname.toLowerCase();
  if (host === "amzn.to" || host === "a.co") return true;
  return /(^|\.)amazon\.[a-z.]+$/i.test(host);
}

export function renderAmazonButton(url) {
  const label = "Check Price on Amazon";
  if (!isAmazonUrl(url)) {
    return `<a class="btn btn-amazon is-pending" aria-disabled="true" tabindex="-1">${label}</a>`;
  }
  return `<a class="btn btn-amazon" href="${esc(url)}" target="_blank" rel="nofollow sponsored noopener noreferrer">${label} <span aria-hidden="true">↗</span><span class="sr-only"> (opens in a new tab)</span></a>`;
}

function slug(value) {
  return value
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function renderPicks(root) {
  const key = root.dataset.picks;
  const collection = collections[key];
  if (!collection) {
    root.innerHTML = `<p class="picks-fallback">These picks are missing from the gear list.</p>`;
    return;
  }
  const prefix = root.dataset.code || "SNK";
  const jumps = `<nav class="jump" aria-label="Categories">${collection.groups
    .map((group) => `<a href="#${slug(group.title)}">${esc(group.title)}</a>`)
    .join("")}</nav>`;
  let count = 0;
  const groups = collection.groups
    .map((group) => {
      const id = slug(group.title);
      const cards = group.items
        .map((item) => {
          count += 1;
          const code = `${prefix}-${String(count).padStart(2, "0")}`;
          const noteHtml = item.note ? `<p class="callout">${esc(item.note)}</p>` : "";
          const button = renderAmazonButton(item.url);
          return `<article class="pick-card">
            <p class="code">${esc(code)}</p>
            <h3>${esc(item.name)}</h3>
            <p>${esc(item.blurb)}</p>
            ${noteHtml}
            ${button}
          </article>`;
        })
        .join("");
      return `<section class="pick-group" id="${id}" aria-labelledby="${id}-title">
        <h2 id="${id}-title">${esc(group.title)}</h2>
        <p class="group-lede">${esc(group.lede)}</p>
        <div class="pick-grid">${cards}</div>
      </section>`;
    })
    .join("");
  const repeat = `<p class="disclosure-repeat">As an Amazon Associate I earn from qualifying purchases.</p>`;
  root.innerHTML = jumps + groups + repeat;
}
