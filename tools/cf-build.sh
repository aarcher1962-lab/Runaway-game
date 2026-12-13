#!/usr/bin/env bash
# Cloudflare Pages build: publish only the arcade and the games, nothing else from the repo
# (no README, posters, figurines or tools). Build command: bash tools/cf-build.sh   Output directory: dist
set -e
rm -rf dist && mkdir dist
cp -r index.html misfit-elf.webp lib src abel able greysen kami finlee dist/
echo "Published files:"; find dist -maxdepth 1
