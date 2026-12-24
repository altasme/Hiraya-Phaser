"""Cave production batch E1-E4 (Director-authorised 2026-12-24): HARD CAP 12 credits in total (cave_ledger.json). Stops at cap or if a job does not debit exactly 1.
usage: python3 gen_cave.py KEY...   Key injected by the network proxy, never printed. Style ref = painted Tamer Center (as in the sample pack)."""
import subprocess, sys, json, os
CAP = 12; REF = "raw/style_ref_tamer_center.png"
STYLE = ("Use the reference image ONLY as the target painting technique and finish: the same hand-painted gouache-and-watercolour look, soft visible brush strokes, layered material texture, "
         "rich colour, thin darker same-hue edges (never black outlines), the same storybook fantasy-adventure mood. Do NOT copy the building, glass, emblem or colours as subject matter. "
         "It must look as if the same artist painted it for the same game. ")
LANG = ("VISUAL LANGUAGE of the Glimmer Hollow cave (shared by every cave asset): cool blue-violet grey stone, deep shadowed values, soft warm-neutral light from the upper left, faint blue-teal mineral veins, "
        "chunky faceted rock planes with painted cracks, tiny pale mineral flecks. ")
CAM = ("Camera: classic top-down village role-playing game view: objects are seen from the FRONT with a slight tilt from above (about 30 degrees), vertical edges stay vertical, no perspective convergence, not isometric. ")
NEG = ("Not pixel art, not a 3D render, not a photograph, no glossy plastic look, no hard black outlines, no text or letters or runes anywhere, no people, no creatures, no logos. ")
BG = ("Isolated on a plain flat pure magenta (#FF00FF) background with wide empty magenta margins between pieces, no ground plane, no scenery, every piece complete and not cropped, only a small soft contact shadow under each piece, no glow halo outside the objects. ")
TEX = "A flat top-down seamless tileable texture filling the ENTIRE image edge to edge, no border, no magenta, no objects, no perspective, even lighting across the whole image, nothing larger than a few percent of the image so it can repeat. "
SUBJ = {
 "floor": TEX + LANG + "Subject: natural cave floor seen straight down: dark cracked bedrock and packed dust, irregular broken flagstones of many different sizes and shapes, scattered pebbles and grit, shallow cracks, faint blue-teal glowing mineral veins in a few cracks, slightly mottled with darker and lighter patches. Overall VERY DARK deep blue-violet grey, mid-dark values only. It must be irregular and organic: absolutely no regular grid, no diagonal hatching, no scales, no repeating motif, no single dominant feature. ",
 "wall": TEX + LANG + "Subject: cave wall rock mass seen straight down from above: jagged stacked angular rock plates and ledges in layers, deep crevices with black-blue shadow, lighter grey-violet edges catching light on their upper-left sides, moss-free, a few faint teal mineral veins. Darker and more rugged than a floor, clearly rock cliff. Irregular and organic: no grid, no repeating motif. ",
 "props": CAM + LANG + "Game asset sheet of cave rock formations, one consistent painted style, on two rows: top row three different stalagmites (one tall and slender, one medium and fat, one cluster of three small spikes); bottom row two stone pillars (one complete tall column joining floor to ceiling with a rough natural shape, one broken pillar with a jagged top and fallen rubble at its foot). Each piece sits directly on the ground line with no separate base. ",
 "crystal_blue": CAM + LANG + "Game asset sheet of luminous BLUE cave crystal clusters in one consistent painted style, four pieces in a row: a small cluster, a medium cluster, a large tall cluster, and a cluster growing out sideways from a chunk of cave rock wall. Deep sapphire-blue crystals with bright inner glow, lighter cyan tips, crisp pale facet highlights; the crystals grow directly out of the ground or the rock with their bottoms sunk into dark stone shadow: NO separate pile of rocks or pebbles as a base. Glow stays inside the crystals. ",
 "crystal_teal": CAM + LANG + "Game asset sheet of luminous TEAL cave crystal clusters in one consistent painted style, four pieces in a row: a small cluster, a medium cluster, a large tall cluster, and a cluster growing out sideways from a chunk of cave rock wall. Emerald-teal green-cyan crystals with bright inner glow, mint tips, crisp pale facet highlights; the crystals grow directly out of the ground or the rock with their bottoms sunk into dark stone shadow: NO separate pile of rocks or pebbles as a base. Glow stays inside the crystals. ",
 "crystal_violet": CAM + LANG + "Game asset sheet of luminous VIOLET cave crystal clusters in one consistent painted style, four pieces in a row: a small cluster, a medium cluster, a large tall cluster, and a cluster growing out sideways from a chunk of cave rock wall. Rich saturated AMETHYST PURPLE and magenta-violet crystals (clearly purple, NOT blue, NOT grey, NOT white) with bright inner glow, pink-lilac tips, crisp pale facet highlights; the crystals grow directly out of the ground or the rock with their bottoms sunk into dark stone shadow: NO separate pile of rocks or pebbles as a base. Glow stays inside the crystals. ",
 "ring": CAM + LANG + "Game asset sheet of one ancient discovery shrine for a magical cave, two variants side by side (left: dormant, dim; right: awakened, softly glowing): a wide round low stone dais about the width of a room, seen from the front with a slight tilt from above, made of the same blue-violet cave stone, with a ring of eight short weathered standing stones set around its rim, a smooth worn circular floor inside and a flat shallow glowing teal-and-violet pool disc at the centre (glow only in the awakened variant, painted soft light inside the disc, no outer halo). No letters, no runes. ",
}
SIZES = {"floor": (1024, 1024), "wall": (1024, 1024)}
led = json.load(open("cave_ledger.json")) if os.path.exists("cave_ledger.json") else {"cap": CAP, "jobs": []}
spent = sum(j.get("credits_debited", 0) for j in led["jobs"])
for k in sys.argv[1:]:
    tag = k.split(":")[0]; key = tag if tag in SUBJ else None
    if key is None: print("unknown", k); continue
    if any(j["key"] == k for j in led["jobs"]): print(k, "already generated, skipped"); continue
    if spent + 1 > CAP: print("CAP REACHED"); break
    tex = key in ("floor", "wall"); W, H = SIZES.get(key, (1536, 1024))
    p = STYLE + SUBJ[key] + NEG + ("" if tex else BG)
    cmd = ["curl", "-s", "-m", "170", "https://api.gamelabstudio.co/v1/generate/image", "--form-string", f"prompt={p}", "-F", f"images=@{REF}", "-F", f"width={W}", "-F", f"height={H}", "-F", "2d=true"]
    if not tex: cmd += ["-F", "transparent_bg=true", "-F", "chroma_key_hex=#FF00FF"]
    r = subprocess.run(cmd, capture_output=True, text=True)
    try: d = json.loads(r.stdout)
    except Exception: print(k, "BAD RESPONSE", r.stdout[:300]); break
    cd = d.get("credits_debited", 0); spent += cd
    led["jobs"].append({"key": k, "job_id": d.get("job_id"), "w": W, "h": H, "credits_debited": cd, "status": d.get("status"), "prompt": p}); json.dump(led, open("cave_ledger.json", "w"), indent=1)
    print(k, d.get("job_id"), d.get("status"), "debited", cd, "total", spent, d.get("error", ""))
    if cd != 1: print("STOP: debit not 1"); break
