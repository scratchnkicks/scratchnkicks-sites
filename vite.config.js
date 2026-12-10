import { defineConfig } from "vite";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { partialsPlugin } from "./vite.partials.js";

const root = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  base: "/",
  plugins: [partialsPlugin()],
  server: {
    host: "127.0.0.1",
    port: 4721,
    strictPort: true,
  },
  preview: {
    host: "127.0.0.1",
    port: 4722,
    strictPort: true,
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
    assetsDir: "assets",
    rollupOptions: {
      input: {
        home: resolve(root, "index.html"),
        shop: resolve(root, "shop.html"),
        gear: resolve(root, "gear.html"),
        gearReselling: resolve(root, "gear-reselling.html"),
        fishing: resolve(root, "fishing-with-lou.html"),
        pool: resolve(root, "lj-pool-life.html"),
        about: resolve(root, "about.html"),
        workWithMe: resolve(root, "work-with-me.html"),
        picks: resolve(root, "picks/index.html"),
        notFound: resolve(root, "404.html"),
      },
    },
  },
});
