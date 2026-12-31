#!/bin/sh
# Final file for YouTube, TikTok and Instagram: H.264 High, yuv420p, BT.709 limited range, AAC, fast start.
# Usage: exportar.sh INPUT.mp4 OUTPUT.mp4
ffmpeg -v error -y -i "$1" -vf "scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p" \
  -c:v libx264 -profile:v high -preset slow -crf 18 -maxrate 18M -bufsize 24M -r 30 -g 60 \
  -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 256k -ar 48000 -movflags +faststart "$2"
