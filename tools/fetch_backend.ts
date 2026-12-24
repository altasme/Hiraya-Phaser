// Checks out the pinned Hiraya Wildlands backend (server, data, art assets) into .backend/. Read-only use: nothing is written back to that repository.
// Private repository: set BACKEND_TOKEN (a read-only token) or have git credentials configured. No token is ever written to disk or logged.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const lock = Object.fromEntries(readFileSync(join(root, "backend.lock"), "utf8").split("\n").filter((l) => l && !l.startsWith("#")).map((l) => l.split("=") as [string, string]));
const dir = join(root, ".backend");
const run = (args: string[], cwd = root) => execFileSync("git", args, { cwd, stdio: ["ignore", "inherit", "inherit"] });
// Only what the browser client and the integration tests need: the server and its pure rules, the data, the art assets the web build uses.
const PATHS = ["server", "data", "client/assets/beasts", "client/assets/world", "client/assets/fonts", "client/assets/brand", "client/assets/vfx", "client/assets/environments", "client/data", "client/src/data", "documentation/design/text"];
const base = lock["repo"]!;
const url = process.env["BACKEND_TOKEN"] ? base.replace("https://", `https://x-access-token:${process.env["BACKEND_TOKEN"]}@`) : (process.env["BACKEND_URL"] ?? base);
if (!existsSync(join(dir, ".git"))) { run(["init", "-q", dir]); run(["remote", "add", "origin", url], dir); run(["sparse-checkout", "init", "--cone"], dir); run(["sparse-checkout", "set", ...PATHS], dir); }
else { run(["remote", "set-url", "origin", url], dir); run(["sparse-checkout", "set", ...PATHS], dir); }
try { execFileSync("git", ["cat-file", "-e", `${lock["commit"]}^{commit}`], { cwd: dir, stdio: "ignore" }); }
catch {   // GitHub serves a fetch of the pinned commit itself (also when it is only on a branch, as with a reviewed-but-unmerged backend change); a plain git path needs BACKEND_REF.
  try { run(["fetch", "-q", "--filter=blob:none", "origin", lock["commit"]!], dir); } catch { run(["fetch", "-q", "--filter=blob:none", "origin", process.env["BACKEND_REF"] ?? "main"], dir); }
}
run(["checkout", "-q", "--detach", lock["commit"]!], dir);
run(["remote", "set-url", "origin", base], dir);    // never leave the token in .git/config
console.log(`backend at ${lock["commit"]} in .backend/`);
