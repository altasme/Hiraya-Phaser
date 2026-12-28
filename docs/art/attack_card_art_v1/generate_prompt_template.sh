#!/bin/bash
# usage: sub.sh N "move description"
N=$1; D=$2
P="Painted landscape card illustration in the same soft painted style as the reference. The creature in the reference image is the hero: keep its design, colours and proportions exactly as in the reference. Show it performing its signature move: $D. Dynamic three-quarter composition, creature on the left-centre, the move filling the right side, painted outdoor background suited to the move. No text, no numbers, no frame, no UI, no people."
curl -s -m 170 https://api.gamelabstudio.co/v1/generate/image --form-string "prompt=$P" -F images=@/tmp/claude-0/s/831887272466/scratchpad/ca/ref$N.png -F width=1536 -F height=1024 -F 2d=true > /tmp/claude-0/s/831887272466/scratchpad/ca/job$N.json
