#!/bin/sh
set -e

DMG_URL="https://github.com/dhairyajangir/honest-releases/releases/download/v1.5.13/honest-1.5.13-arm64.dmg"
TMP_DMG="/tmp/honest-latest.dmg"
MNT_DIR=$(mktemp -d /tmp/honest-mnt.XXXXXX)

echo "Downloading HONEST for macOS..."
curl -fsSL "$DMG_URL" -o "$TMP_DMG"

echo "Installing to /Applications/honest.app..."
hdiutil attach -nobrowse -readonly -mountpoint "$MNT_DIR" "$TMP_DMG" >/dev/null
rm -rf /Applications/honest.app
ditto "$MNT_DIR/honest.app" /Applications/honest.app
hdiutil detach "$MNT_DIR" >/dev/null 2>&1 || true
rmdir "$MNT_DIR" 2>/dev/null || true
rm -f "$TMP_DMG"

echo "HONEST installed at /Applications/honest.app"
