#!/bin/bash
# usage: sub.sh N refgender "style description"
N=$1; G=$2; D=$3
P="The reference image shows three bald cartoon heads on a flat magenta background: front, side (facing right) and back. Paint a hair style on all three heads, the same style in every view: $D. Keep every head exactly as in the reference: same position, size, skull shape, ears, outline weight and flat magenta background; do not add a neck, body, clothes or any other object. Neutral mid-brown grey hair colour with soft darker and lighter strands so it can be recoloured, same soft painted cartoon style and dark brown outline as the heads. Hair must read clearly in all three views."
curl -s -m 170 https://api.gamelabstudio.co/v1/generate/image --form-string "prompt=$P" -F images=@/tmp/claude-0/s/831887272466/scratchpad/hr/ref_$G.png -F width=1536 -F height=1024 -F 2d=true > /tmp/claude-0/s/831887272466/scratchpad/hr/job$N.json
