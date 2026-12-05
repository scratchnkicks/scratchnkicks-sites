import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { footerStores, homeStores, moreGear, shopStores } from "./src/render/fragments.js";

const root = path.dirname(fileURLToPath(import.meta.url));

function read(rel) {
  return fs.readFileSync(path.join(root, rel), "utf8");
}

function pageName(ctx) {
  const filename = ctx?.filename || ctx?.path || "";
  const base = filename.split(/[/\\]/).pop() || "index.html";
  return base.replace(/\.html$/, "") || "index";
}

function applyNav(html, page) {
  const gearPages = new Set(["gear", "gear-reselling", "fishing-with-lou", "lj-pool-life"]);
  const flags = {
    HOME: { active: page === "index", current: page === "index" },
    SHOP: { active: page === "shop", current: page === "shop" },
    GEAR: { active: gearPages.has(page), current: page === "gear" },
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
        const page = pageName(ctx);
        const logo = read("src/partials/logo.html").trim();
        const disclosure = read("src/partials/disclosure.html").trim();
        let header = read("src/partials/header.html").replaceAll("{{LOGO}}", logo);
        let footer = read("src/partials/footer.html").replaceAll("{{LOGO}}", logo);
        header = applyNav(header, page);
        const stores = loadStores();
        return html
          .replaceAll("<!--PARTIAL:HEADER-->", header.trim())
          .replaceAll("<!--PARTIAL:FOOTER-->", footer.trim())
          .replaceAll("<!--PARTIAL:DISCLOSURE-->", disclosure)
          .replaceAll("<!--PARTIAL:HOME_STORES-->", homeStores(stores))
          .replaceAll("<!--PARTIAL:SHOP_STORES-->", shopStores(stores))
          .replaceAll("<!--PARTIAL:FOOTER_STORES-->", footerStores(stores))
          .replaceAll("<!--PARTIAL:MORE_GEAR-->", moreGear(page));
      },
    },
    handleHotUpdate({ file, server }) {
      const normalized = file.split(path.sep).join("/");
      if (normalized.includes("/src/partials/") || normalized.endsWith("/src/data/stores.json")) {
        server.ws.send({ type: "full-reload" });
      }
    },
  };
}
