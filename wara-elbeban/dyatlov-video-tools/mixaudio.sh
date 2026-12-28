#!/bin/bash
# usage: mixaudio.sh voice music out.m4a [music_gain=0.40] [duck_ratio=5]
ffmpeg -v error -y -i "$1" -i "$2" -filter_complex \
"[0:a]aformat=sample_rates=44100:channel_layouts=stereo,asplit=2[v][key];\
[1:a]volume=${4:-0.40}[m];[m][key]sidechaincompress=threshold=0.02:ratio=${5:-5}:attack=30:release=600:makeup=1[md];\
[v][md]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[a]" \
-map "[a]" -c:a aac -b:a 192k "$3"
