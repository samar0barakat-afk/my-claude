cd "$(dirname "$0")"
N=9905;for i in 0 1 2 3;do node mk.js video $((N*i/4)) $((N*(i+1)/4)) p$i.mp4 & done;wait
for i in 0 1 2 3;do echo "file p$i.mp4";done>l.txt
O=/home/user/my-claude/youtube/episodes/02-enfield/output
ffmpeg -v error -y -f concat -safe 0 -i l.txt -i $O/enfield-final.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -movflags +faststart $O/enfield-video.mp4
ls -la $O/enfield-video.mp4;ffprobe -v error -show_entries stream=codec_type,nb_frames,duration -of csv=p=0 $O/enfield-video.mp4
