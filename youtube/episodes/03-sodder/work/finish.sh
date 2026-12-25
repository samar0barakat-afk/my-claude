# warm tone the owner picked for Enfield (sample 2), without afftdn (it swallowed quiet syllables here)
P="highpass=f=80:poles=2,volume=4dB,equalizer=f=180:t=q:w=0.7:g=4,equalizer=f=400:t=q:w=1.1:g=-2,equalizer=f=3000:t=q:w=0.8:g=1,highshelf=f=7000:g=-1.5,acompressor=threshold=-30dB:ratio=1.8:attack=20:release=250:knee=8"
LM="aresample=192000,alimiter=limit=0.8:level=disabled:attack=8:release=200:asc=1,aresample=48000"
I(){ ffmpeg -hide_banner -nostats -i $1 -af "$2ebur128=peak=true" -f null - 2>&1 | grep -A14 Summary | grep -E "I:|Peak:|LRA:" | tr -d '\n'; }
G=$(I voice_raw.wav "$P," | grep -oE "I: +-[0-9.]+" | grep -oE "[0-9.]+"); V=$(python3 -c "print(round($G-13.6,1))")
ffmpeg -v error -y -i voice_raw.wav -af "$P,volume=${V}dB,$LM" -c:a pcm_s24le ../output/sodder-voice.wav; echo gain $V; I ../output/sodder-voice.wav ""
