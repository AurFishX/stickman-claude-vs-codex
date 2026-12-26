#!/usr/bin/env bash
# 一键复现：安装依赖 → 合成音频 → 渲染 750 帧 → 编码最终 mp4
# One-click rebuild of Claude_Code_vs_Codex_intro.mp4
#   ./build.sh               full build
#   WORKERS=4 ./build.sh     fewer parallel Chrome pages (default 6)
#   CHROME_PATH=/path/to/chrome ./build.sh
set -euo pipefail
cd "$(dirname "$0")"
command -v node >/dev/null || { echo "需要 Node.js ≥ 18"; exit 1; }
[ -d node_modules/puppeteer-core ] && [ -x node_modules/ffmpeg-static/ffmpeg ] || npm install --no-audit --no-fund
mkdir -p out
echo "▶ 1/3 合成配乐与音效 (procedural audio)…"
node src/audio/synth.js out/audio.wav
echo "▶ 2/3 渲染帧 + ▶ 3/3 编码 mp4…"
rm -rf out/frames
node render.js --workers "${WORKERS:-6}"
echo "✔ 完成: $(pwd)/Claude_Code_vs_Codex_intro.mp4"
