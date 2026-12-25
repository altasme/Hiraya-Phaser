// Builds the labelled VS-1 TEST BUILD into dist-playtest/ (never into dist/). It differs from the production build only by VITE_TEST_TOOLS=1:
// the sample-data battle route, the "Demo tame" button and the test-build label are compiled in. Rejected/unapproved Beast art is still stripped (same Vite plugin).
// This folder must never be packaged as a release: tools/package_release.ts and `npm run gate` only look at dist/.
import { execFileSync, execSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const run = (args: string[], env: Record<string, string> = {}): void => { execFileSync(process.execPath, args, { cwd: root, stdio: "inherit", env: { ...process.env, ...env } }); };
run([join(root, "node_modules/typescript/bin/tsc"), "--noEmit"]);
run([join(root, "node_modules/vite/bin/vite.js"), "build"], { HIRAYA_OUT_DIR: "dist-playtest", VITE_TEST_TOOLS: "1", VITE_SKIP_SIGNIN: "1", VITE_BUILD_COMMIT: (() => { try { return execSync("git rev-parse --short HEAD", { cwd: root }).toString().trim(); } catch { return ""; } })() });
run([join(root, "tools/compress.ts"), "dist-playtest"]);
console.log("VS-1 TEST BUILD written to dist-playtest/ (labelled, demo taming UI on). Not a release build.");
