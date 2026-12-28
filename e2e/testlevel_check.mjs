// D-DES-097 set-level test tool + signature move against the real server: starter -> set level 12 -> signature unlocked, full HP, never harvestable.
import { startStack } from "../scripts/stack.mjs";
const stack = await startStack(); let ok = 0, bad = 0; const step = (n, c, d = "") => { c ? ok++ : bad++; console.log((c ? "PASS " : "FAIL ") + n + (c ? "" : " " + d)); };
const call = async (m, p, tok, body) => { const r = await fetch(stack.apiUrl + p, { method: m, headers: { "content-type": "application/json", ...(tok ? { authorization: "Bearer " + tok } : {}) }, body: body ? JSON.stringify(body) : undefined }); return { s: r.status, j: await r.json().catch(() => null) }; };
const reg = await call("POST", "/auth/register", null, { email: `t${Date.now()}@example.com`, password: "password1234" }); const tok = reg.j.accessToken;
const claim = await call("POST", "/starters/claim", tok, { speciesId: "beast_ph_01" }); const id = claim.j?.beast?.id;
step("the account has its starter Beast", !!id, JSON.stringify(claim).slice(0, 200));
const list = await call("GET", "/beasts", tok); step("the server reports the test tools switch on", list.j?.testTools === true);
const set = await call("POST", `/beasts/${id}/test-level`, tok, { level: 12 }); step("set level 12", set.s === 200 && set.j?.beast?.level === 12, JSON.stringify(set).slice(0, 200));
const nb = (await call("GET", "/beasts", tok)).j.beasts.find((x) => x.id === id);
step("level 12 with full HP", nb.level === 12 && nb.hp === nb.maxHp, JSON.stringify({ l: nb.level, hp: nb.hp, m: nb.maxHp }));
step("its unlocked cards include Verdant Tempest and the level-12 card", nb.unlockedCards.includes("card_verdant_tempest") && nb.unlockedCards.includes("card_soft_bloom") && nb.unlockedCards.length === 4, JSON.stringify(nb.unlockedCards));
const hp = await call("GET", `/beasts/${id}/harvest-preview`, tok); step("harvest preview says not eligible", hp.j?.preview?.eligible === false);
await stack.stop?.(); console.log(`${ok}/${ok + bad} passed`); process.exit(bad ? 1 : 0);
