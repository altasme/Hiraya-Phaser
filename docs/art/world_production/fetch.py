import json,subprocess,sys,time
L=json.load(open("polish_ledger.json"))
for j in L["jobs"]:
    if j.get("file"): continue
    for _ in range(30):
        r=json.loads(subprocess.run(["curl","-s","-m","30",f"https://api.gamelabstudio.co/v1/jobs/{j['job_id']}"],capture_output=True,text=True).stdout)
        if r["status"] in("completed","failed"): break
        time.sleep(6)
    j["status"]=r["status"]; j["error"]=r.get("error")
    if r["status"]=="completed":
        fn=f"raw/{j['key'].replace(':','_')}_{j['job_id'][:6]}.png"
        subprocess.run(["curl","-s","-m","60","-o",fn,f"https://api.gamelabstudio.co/v1/jobs/{j['job_id']}/artifacts/0"])
        j["file"]=fn
    print(j["key"],j["status"],j.get("file"),j.get("error"))
json.dump(L,open("polish_ledger.json","w"),indent=1)
