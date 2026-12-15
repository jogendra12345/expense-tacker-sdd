import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// Test database: a local PostgreSQL container (`npm run db:test:up`) or the CI service container.
// Tests wipe this database, so they never use DATABASE_URL, which may point at a real database.
process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? "postgres://postgres:postgres@localhost:54329/expense_test";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "jsdom",
    include: ["tests/**/*.test.{ts,tsx}"],
    globalSetup: ["tests/setup/db-global.ts"],
    // Integration tests share one database, so test files run one at a time.
    fileParallelism: false,
  },
});
