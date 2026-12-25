/// <reference types="vite/client" />
// Test-only tools (sample-data battle route, "Demo tame" button). They exist ONLY in `vite dev` and in the browser-e2e build (VITE_TEST_TOOLS=1, built into its own folder).
// The production build (`npm run build`) is compiled with this constant false, so the code and its strings are removed from dist/ (tests/unit/production_build.test.ts).
export const TEST_TOOLS: boolean = !!import.meta.env.DEV || import.meta.env.VITE_TEST_TOOLS === '1';
/** Under-development switch (Director via QA): the plain URL of the labelled test build skips the sign-in screen with a throwaway guest; the Tamer name and the starter are still chosen by the player.
 *  ON only when the build sets VITE_SKIP_SIGNIN=1 (tools/build_playtest.ts does; the e2e build and the production build do not), and never without TEST_TOOLS. To turn it off: remove VITE_SKIP_SIGNIN from tools/build_playtest.ts. ?guest=0 always opens the sign-in screen. */
export const SKIP_SIGN_IN: boolean = TEST_TOOLS && import.meta.env.VITE_SKIP_SIGNIN === '1';
