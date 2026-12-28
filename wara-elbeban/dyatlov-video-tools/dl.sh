#!/bin/bash
# usage: dl.sh listfile outdir
UA="WaraVideoDraft/1.0 (generic-client)"
cd "$2"; i=0
while IFS= read -r f; do i=$((i+1)); [ -z "$f" ] && continue
 n=$(echo "$f" | tr ' ' '_'); h=$(printf "%s" "$n" | md5sum | cut -c1-2)
 url="https://upload.wikimedia.org/wikipedia/commons/${h:0:1}/$h/$(python3 -c "import urllib.parse,sys;print(urllib.parse.quote(sys.argv[1]))" "$n")"
 out="$(printf %02d $i).${f##*.}"
 [ -s "$out" ] && [ $(stat -c%s "$out") -gt 10000 ] && continue
 for t in 1 2 3 4 5 6 7 8; do
   code=$(curl -s -A "$UA" -o "$out" "$url" -w "%{http_code}")
   [ "$code" = 200 ] && { echo "OK $out $f"; break; }
   echo "retry $t $code $f"; sleep $((20*t))
 done
 sleep 15
done < "$1"
echo DONE
