import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { configDefaults, defineConfig } from "vitest/config";

const rootDirectory = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": resolve(rootDirectory, "src"),
      "@protefl": resolve(rootDirectory, "apps/protefl-center/src"),
    },
  },
  test: {
    exclude: [...configDefaults.exclude, "**/.next/**"],
  },
});
