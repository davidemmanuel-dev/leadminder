import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    // Mirror the "@/*" path alias from tsconfig.json.
    alias: { "@": fileURLToPath(new URL("./", import.meta.url)) },
  },
  test: {
    // Unit tests cover plain TypeScript logic, so no browser environment is needed yet.
    environment: "node",
    include: ["tests/unit/**/*.test.ts", "lib/**/*.test.ts"],
  },
});
