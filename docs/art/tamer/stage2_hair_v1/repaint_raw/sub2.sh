#!/bin/bash
# usage: sub2.sh JOBNAME REFFILE "prompt"
N=$1; REF=$2; P=$3
curl -s -m 170 https://api.gamelabstudio.co/v1/generate/image --form-string "prompt=$P" -F images=@/tmp/claude-0/s/831887272466/scratchpad/hr/$REF -F width=1536 -F height=1024 -F 2d=true > /tmp/claude-0/s/831887272466/scratchpad/hr/rjob_$N.json
cat /tmp/claude-0/s/831887272466/scratchpad/hr/rjob_$N.json
