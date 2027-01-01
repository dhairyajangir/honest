#!/bin/sh
set -e

MANIFEST_URL="https://beinghonest.here/latest.json"
ASSET_NAME="honest-1.6.2-arm64.dmg"
DMG_URL="https://github.com/dhairyajangir/honest-releases/releases/download/v1.6.2/honest-1.6.2-arm64.dmg"
TMP_DMG="/tmp/honest-latest.dmg"
MNT_DIR=$(mktemp -d /tmp/honest-mnt.XXXXXX)

echo "Downloading HONEST for macOS..."
curl -fsSL "$DMG_URL" -o "$TMP_DMG"

EXPECTED_SHA=$(curl -fsSL "$MANIFEST_URL" | tr -d '\n' | sed -n "s/.*\"name\": *\"${ASSET_NAME}\"[^}]*\"sha256\": *\"\\([a-fA-F0-9]\\{64\\}\\)\".*/\\1/p")
if [ -z "$EXPECTED_SHA" ]; then
  echo "Could not read a SHA-256 hash for ${ASSET_NAME} from ${MANIFEST_URL}." >&2
  rm -f "$TMP_DMG"
  exit 1
fi
ACTUAL_SHA=$(shasum -a 256 "$TMP_DMG" | awk '{print $1}')
if [ "$ACTUAL_SHA" != "$EXPECTED_SHA" ]; then
  echo "Downloaded installer failed its integrity check." >&2
  rm -f "$TMP_DMG"
  exit 1
fi

echo "Installing to /Applications/honest.app..."
hdiutil attach -nobrowse -readonly -mountpoint "$MNT_DIR" "$TMP_DMG" >/dev/null
rm -rf /Applications/honest.app
ditto "$MNT_DIR/honest.app" /Applications/honest.app
hdiutil detach "$MNT_DIR" >/dev/null 2>&1 || true
rmdir "$MNT_DIR" 2>/dev/null || true
rm -f "$TMP_DMG"

echo "HONEST installed at /Applications/honest.app"
