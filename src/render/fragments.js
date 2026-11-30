function esc(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[ch]);
}

function external(store) {
  const href = esc(store.url);
  const name = esc(store.name);
  return { href, name, newTab: `target="_blank" rel="noopener noreferrer"` };
}

export function homeStores(stores) {
  return stores
    .map((store) => {
      const { href, name, newTab } = external(store);
      const comment = store.id === "mercari"
        ? "<!-- Double-check this Mercari profile URL before launch. Display name: Scratch N Kicks. -->\n"
        : "";
      return `${comment}<a class="store-card" data-store="${esc(store.id)}" href="${href}" ${newTab}>
        <span class="store-top"><span class="mono">${esc(store.mark)}</span><span class="idx"></span><span class="live-pill">Live</span></span>
        <h3 class="store-name">${name}</h3>
        <p class="store-handle">${esc(store.handle)}</p>
        <p class="store-blurb">${esc(store.blurb)}</p>
        <span class="store-go">${esc(store.action)} <span aria-hidden="true">↗</span><span class="sr-only"> (opens in a new tab)</span></span>
      </a>`;
    })
    .join("\n");
}

export function shopStores(stores) {
  return stores
    .map((store) => {
      const { href, name, newTab } = external(store);
      const comment = store.id === "mercari"
        ? "<!-- Double-check this Mercari profile URL before launch. Display name: Scratch N Kicks. -->\n"
        : "";
      return `${comment}<a class="shop-card" data-store="${esc(store.id)}" href="${href}" ${newTab}>
        <span class="store-top"><span class="mono">${esc(store.mark)}</span><span class="idx"></span><span class="live-pill">Live</span></span>
        <h3 class="shop-name">${name}</h3>
        <p class="store-handle">${esc(store.handle)}</p>
        <p class="shop-best">${esc(store.bestFor)}</p>
        <p class="shop-note">${esc(store.note)}</p>
        <span class="store-go">${esc(store.action)} <span aria-hidden="true">↗</span><span class="sr-only"> (opens in a new tab)</span></span>
      </a>`;
    })
    .join("\n");
}

export function footerStores(stores) {
  return stores
    .map((store) => {
      const { href, name, newTab } = external(store);
      return `<li><a href="${href}" ${newTab}>${name}<span class="sr-only"> (opens in a new tab)</span></a></li>`;
    })
    .join("\n");
}

const MORE = [
  ["gear", "./gear.html", "All gear"],
  ["gear-reselling", "./gear-reselling.html", "Scratch N Kicks Picks"],
  ["fishing-with-lou", "./fishing-with-lou.html", "Fishing With Lou"],
  ["lj-pool-life", "./lj-pool-life.html", "LJ Pool Life"],
];

export function moreGear(page) {
  const links = MORE.map(([id, href, label]) => {
    const current = id === page ? ` aria-current="page"` : "";
    return `<a href="${href}"${current}>${label}</a>`;
  }).join("\n");
  return `<nav class="more-gear" aria-label="More gear pages">\n${links}\n</nav>`;
}
