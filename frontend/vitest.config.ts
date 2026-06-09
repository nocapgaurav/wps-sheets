import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Mirror the tsconfig.json path aliases so unit tests can import modules that
// use `@/sheets/...` etc. (vitest doesn't read tsconfig `paths` on its own and
// vite-tsconfig-paths isn't installed). Order matters: the specific per-silo
// aliases must precede the `@/` catch-all so they win.
const abs = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  resolve: {
    alias: [
      { find: /^@\/launcher\//, replacement: abs("./lib/launcher/") },
      { find: /^@\/sheets\//, replacement: abs("./lib/sheets/") },
      { find: /^@\/docs\//, replacement: abs("./lib/docs/") },
      { find: /^@\/slides\//, replacement: abs("./lib/slides/") },
      { find: /^@\//, replacement: abs("./") },
    ],
  },
});
