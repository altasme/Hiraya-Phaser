"""Loading key art try 3 (logo only). Typed Director approval in ART session: Stage 1 cap 3 credits total. ledger ka_ledger.json"""
import subprocess, json
P=("Game title logo emblem only, centred on a perfectly flat solid pure magenta background (#FF00FF), no other elements, no scenery, no shadow on the background, plenty of empty magenta margin around it. "
"An epic, polished AAA fantasy game logo, hand-painted storybook look to match a painted creature-collection adventure game: a heavy carved polished-gold-and-cream stone lettering, the big word HIRAYA in bold fantasy capitals with elegant pointed serifs, bevelled edges, warm gold rim light, above a deep-teal engraved banner with the smaller word WILDLANDS in gold capitals. Behind and around the letters a crest of deep teal metal with gold trim, glowing turquoise crystals, broad green leaves and thin vines growing around the edges, and a subtle sun-ray halo arc on top. Symmetrical, crisp clean silhouette, strong contrast, no magenta colour inside the logo. "
"Reference image: use it for the idea and palette (gold, cream, teal, leaves) but make it MORE epic, cleaner, sharper and more refined. The text must be spelled EXACTLY: HIRAYA on the first line and WILDLANDS on the banner, nothing else, no extra letters, no other words, no tagline. Original design, not pixel art, not 3D render, not a photograph.")
led=json.load(open('ka_ledger.json'))
spent=sum(j.get('credits_debited',0) for j in led['jobs'])
assert spent+1<=led['cap'] and not any(j['key']=='try3_logo' for j in led['jobs']), 'cap/dup'
cmd=["curl","-s","-m","170","https://api.gamelabstudio.co/v1/generate/image","--form-string","prompt="+P,"-F","images=@ref_title2.png","-F","width=1536","-F","height=864","-F","2d=true"]
r=subprocess.run(cmd,capture_output=True,text=True)
d=json.loads(r.stdout); cd=d.get('credits_debited',0)
led['jobs'].append({'key':'try3_logo','job_id':d.get('job_id'),'credits_debited':cd,'status':d.get('status'),'prompt':P}); json.dump(led,open('ka_ledger.json','w'),indent=1)
print(d.get('job_id'),d.get('status'),'debited',cd,'total',spent+cd,d.get('error',''))
