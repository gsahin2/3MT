import { defineConfig } from "vite";

export default defineConfig({
  // Serve static assets from /public
  publicDir: "public",
  // Tell Vite to treat .glb files as static assets, not JS modules to be parsed
  assetsInclude: ['**/*.glb'],
  server: {
    open: true,
  },
});
