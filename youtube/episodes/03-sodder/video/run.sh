# full render in 4 parallel parts, then join with the sound. run from the build dir
V=$(cd "$(dirname "$0")" && pwd);N=15113
for i in 0 1 2 3;do node $V/mk.js video $((N*i/4)) $((N*(i+1)/4)) p$i.mp4 & done;wait
for i in 0 1 2 3;do echo "file p$i.mp4";done>l.txt;O=$V/../output/sodder-video.mp4
ffmpeg -v error -y -f concat -safe 0 -i l.txt -i sA.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 320k -movflags +faststart $O
ls -la $O;ffprobe -v error -show_entries stream=codec_type,width,height,nb_frames,duration -of csv=p=0 $O;echo FIN
