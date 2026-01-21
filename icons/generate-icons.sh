#!/bin/bash
# Creates simple placeholder icons using ImageMagick
# If ImageMagick not available, user can replace with real icons later

for size in 16 48 128; do
  if command -v convert &> /dev/null; then
    convert -size ${size}x${size} xc:blue -gravity center -pointsize $((size/2)) \
      -fill white -annotate +0+0 "LN" "icons/icon-${size}.png"
  else
    echo "ImageMagick not found. Please create icon-${size}.png manually or install ImageMagick."
  fi
done
