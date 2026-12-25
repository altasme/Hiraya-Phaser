"""First-world polish production, Tier 1 items 1-7 (Director-authorised 2026-12-25): HARD CAP 9 credits (7 + 2 retries) in polish_ledger.json.
usage: python3 gen_polish.py KEY[:retryN] ...   Key injected by the network proxy, never printed.
Style ref = the director's reference town (grid and labels removed), used for painting technique, palette and mood only."""
import subprocess, sys, json, os
CAP = 9; REF = "raw/style_ref_town_clean.png"
STYLE = ("Use the reference image ONLY as the target for painting finish, palette richness and mood: a lush, cozy, lived-in fantasy-adventure village painted by hand with soft brush strokes, "
         "layered texture, rich deep colour and thin darker same-hue edges (never black outlines). Do NOT copy its layout, buildings or people; paint the NEW subject below in that same finish. "
         "It must look as if the same artist painted it for the same game as the reference town and the existing painted sample trees. ")
LANG = ("VISUAL LANGUAGE of Hiraya Wildlands (shared by every asset): deep varied forest greens (emerald, dark pine, moss, teal; NEVER yellow-green or lime), warm grey natural stone, warm timber, "
        "teal-and-gold accents (teal fabric with gold trim), pink blossom only as a deliberate accent, soft warm light from the upper left with cool violet-blue shadows on the lower right. ")
CAM = ("Camera: classic top-down village role-playing game view: objects are seen from the FRONT with a slight tilt from above (about 30 degrees), vertical edges stay vertical, no perspective convergence, not isometric. ")
NEG = ("Not pixel art, not a 3D render, not a photograph, no glossy plastic look, no hard black outlines, no text or letters or numbers anywhere, no people, no creatures, no logos. ")
BG = ("Isolated on a plain flat pure magenta (#FF00FF) background with wide empty magenta margins between pieces, no ground plane, no scenery, every piece complete and not cropped, only a small soft contact shadow directly under each piece, no glow halo outside the objects. ")
BGW = ("Isolated on a plain flat pure white (#FFFFFF) background with wide empty white margins between pieces, no ground plane, no scenery, no white parts in the objects, every piece complete and not cropped, only a small soft contact shadow directly under each piece, no halo. ")
SUBJ = {
 "plaza": (CAM + LANG + "Game asset sheet of town plaza furnishings, one consistent painted style, two rows. TOP ROW: two different market stalls, each wide with an open front counter holding crates of fruit, vegetables and flowers, a fabric awning on timber posts (stall one: teal-and-cream stripes with gold trim; stall two: orange-and-cream stripes), and one wooden notice board with a small shingled roof, two posts and blank pinned paper notes. "
   "BOTTOM ROW: two cafe sets, each a round wooden table with two wooden chairs and a large cream parasol (set one cream parasol, set two parasol with a teal rim), and three planters: a long timber flower box overflowing with orange and yellow flowers, a round stone planter with a green shrub, a small crate planter with leafy herbs. Warm timber, teal and gold accents. ", BG),
 "medallion": (CAM + LANG + "Game asset sheet of decorative plaza paving pieces lying FLAT on the ground, drawn with the same 30-degree tilt so circles are squashed into ellipses about 1.7 times wider than tall. TOP: one large oval plaza medallion set into warm grey stone: an outer ring of warm grey stone blocks, a thin gold ring, a deep teal inner field and, at the centre, a gold sprouting-leaf emblem (three leaves on a short stem), painted worn and lived-in. "
   "BOTTOM ROW: four paving inlay pieces seen from the same tilt: a long straight border strip of alternating warm grey and cream pavers, a matching corner piece, a small round teal-and-gold rosette inlay, and a short cobblestone path edge with grass tufts breaking in. ", BG),
 "fences": (CAM + LANG + "Game asset sheet of modular fences and low walls, two rows, one consistent painted style. TOP ROW, warm weathered timber fences with iron nails: a long straight post-and-two-rail fence section, a shorter straight section, a corner post where the rails turn to run away from the viewer, and a section running directly away from the viewer (posts receding). "
   "BOTTOM ROW, low dry-stone garden walls of warm grey stone with flat cap stones and a little moss: a long straight section, a shorter straight section, a corner piece, and an end piece with small flowers growing on top. Each module is separate with magenta space between; each stands on the ground line. ", BG),
 "broadleaf": (CAM + LANG + "Game asset sheet: SIX different broadleaf forest trees, all painted identically in the same style and same scale ratio, trunks standing on the ground line, two rows of three. Each has a sturdy warm brown trunk with visible bark painting and a root flare, crowns made of individually painted leaf clusters lit warm on the upper left with cool shade on the lower right. "
   "(1) a mature round oak with a dense layered emerald crown; (2) a tall oak with a high crown and thick straight trunk in darker green; (3) an ancient moss-covered giant with a huge gnarled trunk, thick roots and moss patches, crown of dark moss green; (4) a maple-like tree with a wide flat crown in varied deep greens with a few warm amber leaves; (5) a medium tree with two-tone blue-green leaf clusters and ridged bark; (6) a small young broadleaf tree. All six have clearly different silhouettes. ", BG),
 "blossom": (CAM + LANG + "Game asset sheet: SIX trees, all painted identically in the same style, trunks standing on the ground line, two rows of three. (1) a large pink cherry-blossom tree with a dense soft rose-pink canopy (true pink, not purple or violet) and a dark brown trunk; (2) a medium pink blossom tree with a lighter airy crown; (3) a small slender pink blossom tree; "
   "(4) a teal blossom tree with a canopy of teal-cyan blossoms and deep green leaves; (5) a large weeping willow with long drooping curtains of silver-green fronds and a thick trunk; (6) a smaller weeping willow. Painted leaf and blossom clusters lit warm on the upper left, cool shade lower right. ", BGW),
 "conifers": (CAM + LANG + "Game asset sheet: EIGHT different slender and coniferous forest trees, all painted identically in the same style and same scale ratio, trunks standing on the ground line, two rows of four. (1) a tall dark-green spruce with stacked tiers; (2) a medium spruce; (3) a small spruce; (4) a pine with layered flat branches; (5) a tall narrow cypress; (6) a slender birch with a pale white-and-grey trunk and an airy crown of small leaves; (7) a young slender tree with a light crown; (8) a tall thin poplar. Deep varied greens (dark pine, emerald, teal-green), never yellow-green. ", BG),
 "floor": (CAM + LANG + "Game asset sheet of forest floor props, small pieces in one consistent painted style, laid out in rows: THREE different ferns; FOUR separate flower patches on small grass tufts (white, blue, orange and yellow flowers; NO pink, NO purple); TWO fallen logs (one long mossy log, one short log with a broken splintered end); TWO tree stumps (one large with visible growth rings on top, one small and mossy); THREE mossy rocks (large, medium, small; warm grey-violet stone with green moss on top); TWO clover and moss ground patches. Each sits directly on the ground line. ", BG),
}
led = json.load(open("polish_ledger.json")) if os.path.exists("polish_ledger.json") else {"cap": CAP, "jobs": []}
spent = sum(j.get("credits_debited", 0) for j in led["jobs"])
for k in sys.argv[1:]:
    tag = k.split(":")[0]
    if tag not in SUBJ: print("unknown", k); continue
    if any(j["key"] == k for j in led["jobs"]): print(k, "already generated, skipped"); continue
    if spent + 1 > CAP: print("CAP REACHED"); break
    subj, bg = SUBJ[tag]; p = STYLE + subj + NEG + bg
    if ":" in k: p = os.environ.get("RETRY_NOTE", "") + p
    cmd = ["curl", "-s", "-m", "170", "https://api.gamelabstudio.co/v1/generate/image", "--form-string", f"prompt={p}", "-F", f"images=@{REF}", "-F", "width=1536", "-F", "height=1024", "-F", "2d=true"]
    r = subprocess.run(cmd, capture_output=True, text=True)
    try: d = json.loads(r.stdout)
    except Exception: print(k, "BAD RESPONSE", r.stdout[:300]); break
    cd = d.get("credits_debited", 0); spent += cd
    led["jobs"].append({"key": k, "job_id": d.get("job_id"), "w": 1536, "h": 1024, "credits_debited": cd, "status": d.get("status"), "prompt": p}); json.dump(led, open("polish_ledger.json", "w"), indent=1)
    print(k, d.get("job_id"), d.get("status"), "debited", cd, "total", spent, d.get("error", ""))
    if cd != 1: print("STOP: debit not 1"); break
