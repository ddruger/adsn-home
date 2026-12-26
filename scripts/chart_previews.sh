#!/bin/sh
# Run from repo root with only the new originals as arguments.
set -eu
for file in "$@"; do
  test "$(identify -format '%wx%h' "$file")" = 1080x1350
  for size in 400 720; do
    dest="${file%.*}-$size.webp"
    test ! -e "$dest"
    convert "$file" -filter Lanczos -resize "${size}x" -strip -quality 82 -define webp:method=6 "$dest"
    test "$(identify -format '%wx%h' "$dest")" = "${size}x$((size*5/4))"
  done
done
