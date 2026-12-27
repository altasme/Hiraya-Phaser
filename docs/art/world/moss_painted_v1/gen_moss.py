"""Painted cave moss (Director typed approval in ART session 2026-12-27): 2 images, HARD CAP 4 credits (moss_ledger.json). usage: python3 gen_moss.py M1 [M2]. Stops at cap or if a job does not debit exactly 1."""
import subprocess, sys, json, os
CAP = 4
STYLE = ("Use the FIRST reference image ONLY as the target painting technique: hand-painted gouache-and-watercolour, soft visible brush strokes, layered texture, rich colour, thin darker same-hue edges (never black outlines). "
         "Use the SECOND reference image for the cave rock colours and the painted look of moss-free boulders: match that blue-violet grey stone. Do NOT copy the objects as subject matter. ")
LANG = "Glimmer Hollow cave, cool blue-violet stone, deep shadows, soft warm-neutral light from the upper left. "
CAM = "Camera: classic top-down village role-playing game view, objects seen from the FRONT with a slight tilt from above, vertical edges stay vertical, not isometric. "
NEG = "Not pixel art, not 3D, not a photograph, no flat vector green blobs, no hard black outlines, no text, no creatures, no people. "
BG = "Isolated on a plain flat pure magenta (#FF00FF) background with wide empty magenta margins between pieces, every piece complete and not cropped, no ground plane, no glow halo outside the objects. "
SUBJ = {
 "M1": CAM + LANG + "Game asset sheet of natural cave MOSS growing ON ROCK, in one painted style, as irregular pieces: on the top row five horizontal moss strips, each a clump of soft deep-green and olive moss with tiny cushion bumps and a few small ferns, sitting on a thin sliver of dark blue-violet rock so it clearly grows out of stone, uneven lumpy upper edge, ragged lower edge; on the bottom row four rounded moss tufts that cling to the base of a rock wall, and two corner pieces (an inside corner and an outside corner) where moss wraps around a rock corner. Moss is dark, damp and muted (forest green, olive, a little teal in the shadows), highlighted on the top-left only. ",
 "M2": CAM + LANG + "Game asset sheet of natural cave moss details in one painted style: four round moss clumps of different sizes sitting directly on small dark rock chunks, four thin crack-moss pieces (moss and tiny vines growing out of a crack in dark blue-violet stone, long and narrow), and three small patches of softly glowing teal cave moss with a few tiny glowing spots (glow stays inside the moss, no outer halo). Muted forest green and olive with teal accents, damp and soft, highlighted top-left only. ",
}
led = json.load(open("moss_ledger.json")) if os.path.exists("moss_ledger.json") else {"cap": CAP, "jobs": []}
spent = sum(j.get("credits_debited", 0) for j in led["jobs"])
for k in sys.argv[1:]:
    if k not in SUBJ: print("unknown", k); continue
    if spent + 1 > CAP: print("CAP REACHED"); break
    p = STYLE + SUBJ[k] + NEG + BG
    cmd = ["curl", "-s", "-m", "170", "https://api.gamelabstudio.co/v1/generate/image", "--form-string", f"prompt={p}", "-F", "images=@ref_style.png", "-F", "images=@ref_boulders.png", "-F", "width=1536", "-F", "height=1024", "-F", "2d=true", "-F", "transparent_bg=true", "-F", "chroma_key_hex=#FF00FF"]
    r = subprocess.run(cmd, capture_output=True, text=True)
    try: d = json.loads(r.stdout)
    except Exception: print(k, "BAD RESPONSE", r.stdout[:300]); break
    cd = d.get("credits_debited", 0); spent += cd
    led["jobs"].append({"key": k, "job_id": d.get("job_id"), "credits_debited": cd, "status": d.get("status"), "prompt": p}); json.dump(led, open("moss_ledger.json", "w"), indent=1)
    print(k, d.get("job_id"), d.get("status"), "debited", cd, "total", spent, d.get("error", ""))
    if cd != 1: print("STOP: debit not 1"); break
