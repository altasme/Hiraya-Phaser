"""Tamer creation STAGE 1 (Director typed approval in ART session 2026-12-27: 'approve tamer creation Stage 1, cap 4 credits'). Bald base heads, male + female. HARD CAP 4 credits total (s1_ledger.json). usage: python3 gen_s1.py male|female [retry-note]"""
import subprocess, sys, json, os
CAP=4; g=sys.argv[1]; note=sys.argv[2] if len(sys.argv)>2 else ""
P=("Using the attached reference head exactly (same head size, same face position, same angle, same line weight, shading and palette), paint ONLY: the same character's completely BALD base head. "
"THREE views side by side, same size, on one baseline: front (left), TRUE side profile exactly 90 degrees facing right (middle), back (right), exactly like the reference layout. "
"Remove ALL hair, ALL eyebrows and ALL eyes (including the eye whites and irises): smooth plain skin where they were, a bald smooth scalp and forehead. KEEP exactly as in the reference: the head shape and size, ears, nose, mouth, jaw and chin, the neck, the cream collar and the top of the teal tunic and shoulders. "
"Do not add any hair, hat, hood, accessory, scrunchie or ponytail. Same skin colour as the reference. "
"Hand-painted clean cel shading, soft two-tone shadow, even dark-brown outline. Original design. No text, no logo, no background detail, no ground shadow. "
"Everything that is not the bald head, neck, collar and tunic top is plain flat magenta #FF00FF."+(" "+note if note else ""))
led=json.load(open("s1_ledger.json")) if os.path.exists("s1_ledger.json") else {"cap":CAP,"jobs":[]}
spent=sum(j.get("credits_debited",0) for j in led["jobs"])
key=g+("_retry" if note else "")
if any(j["key"]==key for j in led["jobs"]): print("already generated",key); sys.exit()
if spent+1>CAP: print("CAP REACHED"); sys.exit()
r=subprocess.run(["curl","-s","-m","170","https://api.gamelabstudio.co/v1/generate/image","--form-string","prompt="+P,"-F",f"images=@ref_{g}_head.png","-F","width=1536","-F","height=1024","-F","2d=true"],capture_output=True,text=True)
try: d=json.loads(r.stdout)
except Exception: print("BAD RESPONSE",r.stdout[:300]); sys.exit()
cd=d.get("credits_debited",0); led["jobs"].append({"key":key,"job_id":d.get("job_id"),"credits_debited":cd,"status":d.get("status"),"prompt":P}); json.dump(led,open("s1_ledger.json","w"),indent=1)
print(key,d.get("job_id"),d.get("status"),"debited",cd,"total",spent+cd,d.get("error",""))
