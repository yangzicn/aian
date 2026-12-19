#!/usr/bin/env bash
# 把 web/ 静态资源复制进 iOS 工程的 AionControl/Web/，供 XcodeGen 作为 folder reference 打进 App。
# 用法：bash scripts/embed-web.sh
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SRC="$ROOT/web"
DST="$ROOT/ios/AionControl/Web"

if [ ! -f "$SRC/index.html" ]; then
  echo "ERROR: $SRC/index.html 不存在，无法嵌入 Web 资源" >&2
  exit 1
fi

rm -rf "$DST"
mkdir -p "$DST"
cp -R "$SRC/." "$DST/"
find "$DST" -name '.DS_Store' -delete 2>/dev/null || true

echo "Web assets embedded: $SRC -> $DST"
echo "Files: $(find "$DST" -type f | wc -l | tr -d ' ')"
