"""Loading key art Stage 1 (Director typed approval in ART session 2026-12-27): HARD CAP 3 credits in total, tries 1-3 (ka_ledger.json). usage: python3 gen_ka.py try1"""
import subprocess, sys, json, os
CAP = 3
P = ("Epic wide painted key art for a creature-collection adventure game, 16:9 landscape, hand-painted storybook gouache-and-watercolour look with rich colour, soft visible brush strokes, thin darker same-hue edges (no hard black outlines), legendary, heroic, fun and competitive, AAA game-poster quality, high detail. "
 "Reference images: (1) male Tamer turnaround, (2) female Tamer turnaround, (3) Sprigdeer, a slender tan deer with a huge mane and tail of broad green leaves, (4) Hoodfang, a black-and-purple cobra with a wide hood showing two yellow-green eye markings, (5) the current game logo, used ONLY for the words and colour mood: REDESIGN it, do not copy its shape. "
 "Keep the four characters EXACTLY as designed in the references: same faces, hair, clothes, colours and body shapes; only poses change. Male Tamer: messy dark-brown hair, teal sleeveless vest, tan shorts, brown fingerless gloves, brown boots, brown satchel. Female Tamer: auburn high ponytail with a green leaf scrunchie, coral-and-white jacket, olive wrap skirt over dark shorts, brown boots, brown satchel. "
 "COMPOSITION: dynamic face-off. LEFT: the male Tamer in a forward fighting stance, fist clenched, shouting, with Sprigdeer rearing up beside him in swirling green leaf energy. RIGHT: the female Tamer thrusting one arm forward in a casting pose, fierce, with Hoodfang rising and lunging beside her in swirling purple venom energy. CENTRE-BACK, rising above the light burst between them and filling the upper centre of the sky: ONE NEW COLOSSAL LEGENDARY BEAST of original design, a majestic winged guardian of the wilds: a huge winged elk-lion hybrid built of living bark and glowing amber crystal, enormous crystal antlers branching like a tree of light, a flowing mane of golden sun-rays and leaves, wide translucent wings made of light and leaves, a radiant halo ring behind its head, calm and awe-inspiring, seen slightly from below so it feels huge, painted in the same storybook style. It must look completely original, not like any existing franchise creature. "
 "CENTRE FOREGROUND: a blinding golden-white light burst with sparks and cracked stone where the two energies meet. Background: misty fantasy wilderness, giant ancient trees, a ruined shrine gate, waterfall cliffs, a glowing mountain, luminous dawn sky with warm rim light. "
 "TITLE: paint a large, epic, AAA game-title emblem at the top centre, over the sky between the beast and the top edge: a shield-and-crest style metal logo in polished gold and deep teal with crystal accents and leaf ornaments, the big word HIRAYA in heavy bold fantasy capital letters above a smaller banner reading WILDLANDS. The text must be spelled EXACTLY: HIRAYA on the first line and WILDLANDS on the banner, nothing else, no extra words or letters. "
 "No other text, no UI, no logos besides the title. Keep the bottom 15 percent calm foreground grass and stone. Original design, not pixel art, not 3D, not a photograph.")
led = json.load(open("ka_ledger.json")) if os.path.exists("ka_ledger.json") else {"cap": CAP, "jobs": []}
spent = sum(j.get("credits_debited", 0) for j in led["jobs"])
k = sys.argv[1]
if any(j["key"] == k for j in led["jobs"]): print("already generated"); sys.exit()
if spent + 1 > CAP: print("CAP REACHED"); sys.exit()
cmd = ["curl", "-s", "-m", "170", "https://api.gamelabstudio.co/v1/generate/image", "--form-string", f"prompt={P}", "-F", "images=@ref_tamer_m.png", "-F", "images=@ref_tamer_f.png", "-F", "images=@ref_sprigdeer.png", "-F", "images=@ref_hoodfang.png", "-F", "images=@ref_logo.png", "-F", "width=1536", "-F", "height=864", "-F", "2d=true"]
r = subprocess.run(cmd, capture_output=True, text=True)
try: d = json.loads(r.stdout)
except Exception: print("BAD RESPONSE", r.stdout[:300]); sys.exit()
cd = d.get("credits_debited", 0); spent += cd
led["jobs"].append({"key": k, "job_id": d.get("job_id"), "credits_debited": cd, "status": d.get("status"), "prompt": P}); json.dump(led, open("ka_ledger.json", "w"), indent=1)
print(k, d.get("job_id"), d.get("status"), "debited", cd, "total", spent, d.get("error", ""))
