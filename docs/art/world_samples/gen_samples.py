"""World sample pack (Director-authorised 2026-12-24): HARD CAP 8 credits, one job per asset, no retries.
usage: python3 gen_samples.py KEY...   (keys below). ledger.json records job ids and debits; the script stops at the cap or when a job does not debit exactly 1.
The key is injected by the network proxy; it is never printed or stored. The style reference is the painted Tamer Center (base_graded) on magenta."""
import subprocess, sys, json, os
CAP = 8
REF = "raw/style_ref_tamer_center.png"
STYLE = ("Use the reference image ONLY as the target painting technique and finish: the same hand-painted gouache-and-watercolour look, soft visible brush strokes, layered material texture, "
         "rich warm key light from the upper left with warm highlights and gentle cool shadow, thin darker same-hue edges (never black outlines), the same cheerful storybook fantasy-adventure mood and colour richness. "
         "Do NOT copy the building, its glass, its emblem or its colours as subject matter. The result must look as if the same artist painted it for the same game. ")
CAM = ("Camera: classic top-down village role-playing game view: objects are seen from the FRONT with a slight tilt from above (about 30 degrees), "
       "so the front face and a little of the top are visible, vertical edges stay vertical, no perspective convergence, not isometric, not a corner view. ")
NEG = ("Not pixel art, not a 3D render, not a photograph, no glossy plastic look, no hard black outlines, no text or letters anywhere, no people, no creatures, no logos. ")
BG = ("Isolated on a plain flat pure magenta (#FF00FF) background with wide empty magenta margins between pieces, no ground plane, no scenery, every piece complete and not cropped, "
      "only a small soft contact shadow directly under each piece, no glow halo outside the objects. ")
SUBJ = {
 "tree_family": ("Game asset sheet: a FAMILY of three different forest trees side by side, all painted identically in the same style and same scale ratio, trunks standing on the ground line: "
   "(1) a broad leafy tree with a wide layered crown in rich sun-lit green; (2) a tall narrow conifer-like tree with stacked tiers of deep green foliage; (3) a slender young tree with a light airy crown in fresh yellow-green. "
   "Each has a sturdy warm brown trunk with visible bark painting, a small root flare, individually painted leaf clusters with warm light on the upper-left side and cool green shadow on the lower-right, a thin darker green edge. "
   "The three trees belong together as one species family of one enchanted forest. "),
 "rock_formation": ("Game asset sheet: one large distinctive rock formation as the hero piece, a stack of three mossy grey-violet boulders leaning together with a small natural arch gap, soft green moss on top, tiny pale flowers in the cracks, "
   "plus two smaller single mossy boulders of different shapes beside it. Layered painted stone texture, warm light on the top-left faces, cool violet-grey shade on the right, thin darker edges. "),
 "signpost": ("Game asset sheet: two wooden signposts side by side, both made of warm weathered timber like a guild hall's wood, with small iron nails: (1) a single post with one pointed arrow board; "
   "(2) a taller post with two pointed arrow boards pointing in opposite directions. Each board is BLANK except one small carved teal-and-gold sprouting-leaf emblem (two leaves on a stem) near the post. No letters at all. "),
 "bench": ("Game asset sheet: two wooden town benches side by side, both made of warm timber planks with a darker wooden frame, iron brackets, and two curved legs, a comfortable plaza bench seen from the front: "
   "(1) a plain bench; (2) a bench with a small teal cushion pad. Painted wood grain, warm highlight on the top edges, soft shadow beneath. "),
 "cave_floor": ("A single flat top-down seamless TILEABLE texture tile of a magical cave floor, filling the ENTIRE image edge to edge with NO border, NO magenta and NO objects: cool violet-grey stone ground with fine hand-painted cracks, "
   "tiny pale mineral flecks, a few faint blue-teal glowing veins, subtle mottled light and dark patches, even lighting across the whole tile so it repeats without visible seams, all patterns continue across all four edges. Looking straight down at the ground. "),
 "crystal": ("Game asset sheet: three luminous cave crystal clusters side by side on small rock bases: (1) glowing blue, (2) glowing teal, (3) glowing violet. Each cluster is a group of tall faceted crystals of different heights, "
   "painted with bright inner glow, lighter tips, darker saturated bases, crisp pale highlight facets on the upper-left, painted not rendered; the glow stays inside the crystals (no outer halo). Set on grey-violet cave rock. "),
 "vegetation": ("Game asset sheet of forest ground cover and vegetation, separate pieces in one consistent painted style: two different leafy ferns, one round flowering bush with small pink and white blossoms, "
   "one patch of green moss with tiny clover, three small bunches of wildflowers (blue, orange, white), two grass tufts, and a few fallen autumn leaves. Warm light from the upper left, thin darker green edges. "),
 "river_prop": ("Game asset sheet of river-bank environmental props in one consistent painted style: two clumps of tall green reeds with brown cattail heads of different sizes, a group of three floating pink-flowered lily pads on a small patch of blue water, "
   "a small cluster of three flat stepping stones with wet dark edges and a bit of moss, and one short piece of pale driftwood. Warm light from the upper left, thin darker edges, soft shadow beneath each piece. "),
}
ORDER = ["tree_family", "rock_formation", "signpost", "bench", "cave_floor", "crystal", "vegetation", "river_prop"]
W, H = 1536, 1024
led = json.load(open("ledger.json")) if os.path.exists("ledger.json") else {"cap": CAP, "jobs": []}
spent = sum(j.get("credits_debited", 0) for j in led["jobs"])
for k in sys.argv[1:]:
    if any(j["key"] == k for j in led["jobs"]): print(k, "already generated, skipped"); continue
    if spent + 1 > CAP: print("CAP REACHED"); break
    tile = k == "cave_floor"
    p = STYLE + ("" if tile else CAM) + SUBJ[k] + NEG + ("" if tile else BG)
    cmd = ["curl", "-s", "-m", "170", "https://api.gamelabstudio.co/v1/generate/image", "--form-string", f"prompt={p}", "-F", f"images=@{REF}", "-F", f"width={W}", "-F", f"height={H}", "-F", "2d=true"]
    if not tile: cmd += ["-F", "transparent_bg=true", "-F", "chroma_key_hex=#FF00FF"]
    r = subprocess.run(cmd, capture_output=True, text=True)
    try: d = json.loads(r.stdout)
    except Exception: print(k, "BAD RESPONSE", r.stdout[:300]); break
    cd = d.get("credits_debited", 0); spent += cd
    led["jobs"].append({"key": k, "job_id": d.get("job_id"), "w": W, "h": H, "credits_debited": cd, "status": d.get("status"), "prompt": p}); json.dump(led, open("ledger.json", "w"), indent=1)
    print(k, d.get("job_id"), d.get("status"), "debited", cd, "total", spent, d.get("error", ""))
    if cd != 1: print("STOP: debit not 1"); break
