#!/bin/sh
# Trae la última versión de Gato MapMaker a mapmaker/src y vuelve a aplicar
# los cambios de VVG (abrir mapa por URL, botón de volver, sin service worker).
# Uso: sh scripts/sync-mapmaker.sh [rama]   (por defecto: main)
set -eu
ROOT=$(cd "$(dirname "$0")/.." && pwd)
REF=${1:-main}
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
git clone --quiet --depth 1 --branch "$REF" https://github.com/Izukas017/gato-mapmaker "$TMP/gato"
rm -rf "$ROOT/mapmaker/src"
cp -r "$TMP/gato/src" "$ROOT/mapmaker/src"
rm -rf "$ROOT/mapmaker/src/engine/__tests__"
for f in icon.svg icon-192.png icon-512.png apple-touch-icon.png; do
  cp "$TMP/gato/public/$f" "$ROOT/public/mapmaker/$f"
done
cd "$ROOT/mapmaker"
if patch -p1 -d src --forward --no-backup-if-mismatch < vvg.patch; then
  git -C "$TMP/gato" rev-parse HEAD > UPSTREAM
  echo "Gato MapMaker sincronizado en $(cat UPSTREAM). Revisa con: npm run build"
else
  echo "Algún cambio de VVG no encaja con la versión nueva: revisa los .rej en mapmaker/src" >&2
  exit 1
fi
