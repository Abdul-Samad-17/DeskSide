import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts", "features/**/*.test.ts"],
    exclude: ["tests/rls/**"],
  },
});
