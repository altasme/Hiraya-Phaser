import { defineConfig } from "vitest/config";
// Three levels: unit (no network), integration (the REAL pinned server stack + real sockets), e2e (production build + real server + Chromium; see tests/e2e).
export default defineConfig({ test: { fileParallelism: false, projects: [
  { test: { name: "unit", include: ["tests/unit/**/*.test.ts"], environment: "node" } },
  { test: { name: "integration", include: ["tests/integration/**/*.test.ts"], environment: "node", testTimeout: 30000, hookTimeout: 60000 } },
  { test: { name: "e2e", include: ["tests/e2e/**/*.test.ts"], environment: "node", testTimeout: 180000, hookTimeout: 120000 } },
] } });
