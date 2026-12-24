/// <reference types="vite/client" />
// Test-only tools (sample-data battle route, "Demo tame" button). They exist ONLY in `vite dev` and in the browser-e2e build (VITE_TEST_TOOLS=1, built into its own folder).
// The production build (`npm run build`) is compiled with this constant false, so the code and its strings are removed from dist/ (tests/unit/production_build.test.ts).
export const TEST_TOOLS: boolean = !!import.meta.env.DEV || import.meta.env.VITE_TEST_TOOLS === '1';
