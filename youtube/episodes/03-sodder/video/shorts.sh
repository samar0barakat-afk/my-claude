# the three Shorts: needs the episode's build dir (g/, sA.wav, v.npy, sfx_only.npy, idx/env/credits.json). run from there: shorts.sh PYTHON
V=$(cd "$(dirname "$0")" && pwd);PY=${1:-python3};O=$V/../output;mkdir -p sh
$PY $V/shorts_subs.py $V/../work >sh/subs.log && $PY $V/shorts_sound.py sh >sh/sound.log || exit 1
A=short-1-lawha;B=short-2-adm;C=short-3-soora
node $V/shorts.js video $A 0 697 sh/$A.v.mp4 & node $V/shorts.js video $B 0 656 sh/b0.mp4 & node $V/shorts.js video $B 656 1313 sh/b1.mp4 & node $V/shorts.js video $C 0 906 sh/$C.v.mp4 & wait
printf "file b0.mp4\nfile b1.mp4\n">sh/l.txt;ffmpeg -v error -y -f concat -safe 0 -i sh/l.txt -c copy sh/$B.v.mp4
for n in $A $B $C;do ffmpeg -v error -y -i sh/$n.v.mp4 -i sh/$n.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 320k -movflags +faststart $O/$n.mp4;ls -la $O/$n.mp4;done;echo FIN
