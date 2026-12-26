#!/usr/bin/env python3
"""Portrait-test generator. HARD CAP 12 credits incl. rejects. Usage: gen.py <key> <prompt-file> [w h]. Logs ledger.json. Never prints keys (proxy injects them)."""
import json, os, subprocess, sys, time
CAP = 12; led = json.load(open("ledger.json")) if os.path.exists("ledger.json") else {"cap": CAP, "jobs": []}
spent = sum(j.get("credits_debited", 0) for j in led["jobs"])
key, pf = sys.argv[1], sys.argv[2]; w, h = (sys.argv[3], sys.argv[4]) if len(sys.argv) > 4 else ("1024", "1280")
if spent + 1 > CAP: print("CAP REACHED", spent); sys.exit(1)
p = open(pf).read().strip()
cmd = ["curl", "-s", "-m", "180", "https://api.gamelabstudio.co/v1/generate/image", "--form-string", f"prompt={p}", "-F", f"images=@{os.environ.get("REF","ref.png")}", "-F", f"width={w}", "-F", f"height={h}", "-F", "2d=true", "-F", "transparent_bg=true", "-F", "chroma_key_hex=#FF00FF"]
r = subprocess.run(cmd, capture_output=True, text=True)
try: d = json.loads(r.stdout)
except Exception: print("BAD RESPONSE", r.stdout[:300]); sys.exit(2)
cd = d.get("credits_debited", 0); led["jobs"].append({"key": key, "job_id": d.get("job_id"), "w": w, "h": h, "credits_debited": cd, "status": d.get("status"), "prompt": p}); json.dump(led, open("ledger.json", "w"), indent=1)
print(key, d.get("job_id"), d.get("status"), "debited", cd, "total", spent + cd, d.get("error", ""))
jid = d.get("job_id")
for _ in range(40):
    if d.get("status") == "completed": break
    time.sleep(5); d = json.loads(subprocess.run(["curl", "-s", "-m", "30", f"https://api.gamelabstudio.co/v1/jobs/{jid}"], capture_output=True, text=True).stdout); print(" status", d.get("status"))
if d.get("status") == "completed": subprocess.run(["curl", "-s", "-m", "120", "-o", f"{key}.png", f"https://api.gamelabstudio.co/v1/jobs/{jid}/artifacts/0"]); print("saved", key + ".png")
