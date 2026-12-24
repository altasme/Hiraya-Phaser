# Known limitations (integrated app)
1. **Open Director decision: UI technology.** Screens are ART canvas screens (`UIScene`); ART reports a directive for DOM panels. Not changed by ENG. See INTEGRATION_ART_DES.
2. **CI never ran on GitHub.** Local evidence only (TESTING.md). Needs `BACKEND_TOKEN`.
3. Redmi 14C physical test gate OPEN. No Android approval claimed. Windows not tested. Only Chromium (SwiftShader, no GPU) was exercised.
4. Security finding S-1 (server repo, open): the battle `view` sent to clients includes RNG stream state. Fix belongs to the server; the client does not use it.
5. Refresh token is kept in `localStorage` (survives reload; readable by any script in the origin). Mitigated by the strict CSP in `tools/serve.ts`/nginx; a cookie-based session would need a server change.
6. Two stack launchers exist (`scripts/stack.mjs` DES, `tools/stack.ts` ENG). Both start the real server; to be merged.
7. Only one battle background (forest) has art. Portrait phones show a rotate prompt.
8. Beast art default is the approved M1 set; v2 is comparison-only (`?beasts=v2`).
9. `main` does not contain this integration until the Director approves it.
10. Payments, monetisation and blockchain are NOT activated; BE conversion/BC taming assumptions are not invented.
