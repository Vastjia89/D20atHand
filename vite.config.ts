import { copyFileSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

/**
 * GitHub Pages non conosce le rotte di React Router: per un indirizzo come
 * /D20atHand/encounter serve 404.html. Essendo una copia di index.html,
 * l'app si avvia comunque e apre la pagina giusta.
 */
function githubPagesFallback(): Plugin {
  let outDir = "dist";
  return {
    name: "github-pages-fallback",
    apply: "build",
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      copyFileSync(resolve(outDir, "index.html"), resolve(outDir, "404.html"));
    },
  };
}

export default defineConfig(({ command, isPreview }) => ({
  plugins: [react(), githubPagesFallback()],
  // In dev: "/"  |  In build e anteprima (GitHub Pages): "/D20atHand/"
  base: command === "build" || isPreview ? "/D20atHand/" : "/",
}));
