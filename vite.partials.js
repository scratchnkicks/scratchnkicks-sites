import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { footerStores, homeStores, moreGear, shopStores } from "./src/render/fragments.js";
import { renderTop10Archive, renderTop10Cards, renderTop10Head } from "./src/render/top10.js";

const root = path.dirname(fileURLToPath(import.meta.url));
const GA_MEASUREMENT_ID = "G-R2KXCT1S3B";

function read(rel) {
  return fs.readFileSync(path.join(root, rel), "utf8");
}

function pageContext(ctx) {
  const filename = String(ctx?.filename || "").split(path.sep).join("/");
  const urlPath = String(ctx?.path || "");
  if (filename.endsWith("/picks/index.html") || /\/picks\/(?:index\.html)?$/.test(urlPath)) {
    return { page: "picks", prefix: "../" };
  }
  const base = (filename.split("/").pop() || "index.html").replace(/\.html$/, "") || "index";
  return { page: base, prefix: "./" };
}

function withPrefix(html, prefix) {
  if (prefix === "./") return html;
  return html.replaceAll('href="./', `href="${prefix}`).replaceAll('src="./', 'src="/');
}

function applyNav(html, page) {
  const gearPages = new Set(["gear", "gear-reselling", "fishing-with-lou", "lj-pool-life"]);
  const flags = {
    HOME: { active: page === "index", current: page === "index" },
    SHOP: { active: page === "shop", current: page === "shop" },
    GEAR: { active: gearPages.has(page), current: page === "gear" },
    PICKS: { active: page === "picks", current: page === "picks" },
    ABOUT: { active: page === "about", current: page === "about" },
    WORK: { active: page === "work-with-me", current: page === "work-with-me" },
    RESELL: { active: page === "gear-reselling", current: page === "gear-reselling" },
    FISHING: { active: page === "fishing-with-lou", current: page === "fishing-with-lou" },
    POOL: { active: page === "lj-pool-life", current: page === "lj-pool-life" },
  };
  let out = html;
  for (const [key, flag] of Object.entries(flags)) {
    out = out.replaceAll(`{{ACTIVE_${key}}}`, flag.active ? " is-active" : "");
    out = out.replaceAll(`{{CURRENT_${key}}}`, flag.current ? ' aria-current="page"' : "");
  }
  return out;
}

function skipAnalytics(ctx) {
  const filename = String(ctx?.filename || "").split(path.sep).join("/");
  const urlPath = String(ctx?.path || "");
  return filename.includes("/public/social/") || urlPath === "/social" || urlPath.startsWith("/social/");
}

function injectAnalytics(html) {
  if (html.includes(GA_MEASUREMENT_ID)) return html;
  const snippet = read("src/partials/analytics.html").trim();
  const indented = snippet
    .split("\n")
    .map((line) => `  ${line}`)
    .join("\n");
  if (!/<head(?:\s[^>]*)?>/i.test(html)) {
    throw new Error("Cannot inject GA4: page is missing <head>");
  }
  return html.replace(/<head(?:\s[^>]*)?>/i, (open) => `${open}\n${indented}`);
}

function loadStores() {
  const stores = JSON.parse(read("src/data/stores.json"));
  if (!Array.isArray(stores) || stores.length !== 4) {
    throw new Error("src/data/stores.json must list exactly 4 stores");
  }
  for (const store of stores) {
    let url;
    try {
      url = new URL(store.url);
    } catch {
      throw new Error(`Store ${store.id} has an invalid URL`);
    }
    if (url.protocol !== "https:") {
      throw new Error(`Store ${store.id} must use https`);
    }
  }
  return stores;
}

export function partialsPlugin() {
  return {
    name: "snk-partials",
    transformIndexHtml: {
      order: "pre",
      handler(html, ctx) {
        const { page, prefix } = pageContext(ctx);
        const logo = read("src/partials/logo.html").trim();
        const disclosure = read("src/partials/disclosure.html").trim();
        let header = read("src/partials/header.html").replaceAll("{{LOGO}}", logo);
        let footer = read("src/partials/footer.html").replaceAll("{{LOGO}}", logo);
        header = withPrefix(applyNav(header, page), prefix);
        footer = withPrefix(footer, prefix);
        const stores = loadStores();
        let out = html
          .replaceAll("<!--PARTIAL:HEADER-->", header.trim())
          .replaceAll("<!--PARTIAL:FOOTER-->", footer.trim())
          .replaceAll("<!--PARTIAL:DISCLOSURE-->", disclosure)
          .replaceAll("<!--PARTIAL:HOME_STORES-->", homeStores(stores))
          .replaceAll("<!--PARTIAL:SHOP_STORES-->", shopStores(stores))
          .replaceAll("<!--PARTIAL:FOOTER_STORES-->", footerStores(stores))
          .replaceAll("<!--PARTIAL:MORE_GEAR-->", moreGear(page));
        if (out.includes("<!--PARTIAL:TOP10")) {
          out = out
            .replaceAll("<!--PARTIAL:TOP10_HEAD-->", renderTop10Head())
            .replaceAll("<!--PARTIAL:TOP10_ARCHIVE-->", renderTop10Archive())
            .replaceAll("<!--PARTIAL:TOP10-->", renderTop10Cards());
        }
        if (!skipAnalytics(ctx)) out = injectAnalytics(out);
        return out;
      },
    },
    handleHotUpdate({ file, server }) {
      const normalized = file.split(path.sep).join("/");
      if (
        normalized.includes("/src/partials/") ||
        normalized.endsWith("/src/data/stores.json") ||
        normalized.endsWith("/src/data/top10.json") ||
        normalized.endsWith("/src/data/top10-archive.json")
      ) {
        server.ws.send({ type: "full-reload" });
      }
    },
  };
}
