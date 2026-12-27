"""Loading key art Stage 1 (Director typed approval in ART session 2026-12-27): ONE image, HARD CAP 3 credits (ka_ledger.json). usage: python3 gen_ka.py try1"""
import subprocess, sys, json, os
CAP = 3
P = ("Epic wide painted key art for a creature-collection adventure game, 16:9 landscape, hand-painted storybook gouache-and-watercolour look with rich colour, soft visible brush strokes, thin darker same-hue edges (no hard black outlines), legendary, heroic, fun and competitive, high detail. "
 "Reference images: (1) male Tamer turnaround, (2) female Tamer turnaround, (3) Sprigdeer, a slender tan deer with a huge mane and tail of broad green leaves, (4) Hoodfang, a black-and-purple cobra with a wide hood showing two yellow-green eye markings. "
 "Keep these four characters EXACTLY as designed in the references: same faces, hair, clothes, colours and body shapes; only the poses change. Male Tamer: messy dark-brown hair, teal sleeveless vest, tan shorts, brown fingerless gloves, brown boots, small brown satchel. Female Tamer: auburn high ponytail with a green leaf scrunchie, coral-and-white jacket, olive wrap skirt over dark shorts, brown boots, brown satchel. "
 "COMPOSITION: dynamic face-off. LEFT: the male Tamer in a forward fighting stance, fist clenched, determined shouting face, with Sprigdeer rearing up beside and behind him wrapped in swirling green leaf energy. RIGHT: the female Tamer thrusting one arm forward in a casting pose, fierce expression, with Hoodfang rising and lunging forward beside her, hood flared, wrapped in swirling purple venom energy. "
 "CENTRE: where the two energies meet on the ground, a blinding golden-white light burst with sparks and cracked stone, rays spreading outwards. Large, bold, readable figures filling the lower two thirds. "
 "BACKGROUND: an epic misty fantasy wilderness: giant ancient trees, a ruined stone shrine gate, a waterfall cliff and a far glowing mountain under a luminous dawn sky, warm rim light, cool shadows. The TOP CENTRE of the picture, above the light burst, must stay open sky and mountain with no characters and NO text, so a title can be placed there later. Keep the bottom 15 percent calm foreground grass and stone. "
 "Do not paint any text, letters, logos or UI. Original design, not pixel art, not 3D, not a photograph.")
led = json.load(open("ka_ledger.json")) if os.path.exists("ka_ledger.json") else {"cap": CAP, "jobs": []}
spent = sum(j.get("credits_debited", 0) for j in led["jobs"])
k = sys.argv[1]
if any(j["key"] == k for j in led["jobs"]): print("already generated"); sys.exit()
if spent + 1 > CAP: print("CAP REACHED"); sys.exit()
cmd = ["curl", "-s", "-m", "170", "https://api.gamelabstudio.co/v1/generate/image", "--form-string", f"prompt={P}", "-F", "images=@ref_tamer_m.png", "-F", "images=@ref_tamer_f.png", "-F", "images=@ref_sprigdeer.png", "-F", "images=@ref_hoodfang.png", "-F", "width=1536", "-F", "height=864", "-F", "2d=true"]
r = subprocess.run(cmd, capture_output=True, text=True)
try: d = json.loads(r.stdout)
except Exception: print("BAD RESPONSE", r.stdout[:300]); sys.exit()
cd = d.get("credits_debited", 0); spent += cd
led["jobs"].append({"key": k, "job_id": d.get("job_id"), "credits_debited": cd, "status": d.get("status"), "prompt": P}); json.dump(led, open("ka_ledger.json", "w"), indent=1)
print(k, d.get("job_id"), d.get("status"), "debited", cd, "total", spent, d.get("error", ""))
