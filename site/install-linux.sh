#!/bin/sh
set -e

MANIFEST_URL="https://beinghonest.here/latest.json"
ASSET_NAME="honest-1.6.2-x64.AppImage"
APPIMAGE_URL="https://github.com/dhairyajangir/honest-releases/releases/download/v1.6.2/honest-1.6.2-x64.AppImage"
INSTALL_DIR="${HOME}/.local/bin"
TARGET_PATH="${INSTALL_DIR}/honest"
DESKTOP_DIR="${HOME}/.local/share/applications"

mkdir -p "$INSTALL_DIR" "$DESKTOP_DIR"

echo "Downloading HONEST for Linux (x64 AppImage)..."
curl -fsSL "$APPIMAGE_URL" -o "${TARGET_PATH}.tmp"

EXPECTED_SHA=$(curl -fsSL "$MANIFEST_URL" | tr -d '\n' | sed -n "s/.*\"name\": *\"${ASSET_NAME}\"[^}]*\"sha256\": *\"\\([a-fA-F0-9]\\{64\\}\\)\".*/\\1/p")
if [ -z "$EXPECTED_SHA" ]; then
  echo "Could not read a SHA-256 hash for ${ASSET_NAME} from ${MANIFEST_URL}." >&2
  rm -f "${TARGET_PATH}.tmp"
  exit 1
fi
ACTUAL_SHA=$(sha256sum "${TARGET_PATH}.tmp" | awk '{print $1}')
if [ "$ACTUAL_SHA" != "$EXPECTED_SHA" ]; then
  echo "Downloaded installer failed its integrity check." >&2
  rm -f "${TARGET_PATH}.tmp"
  exit 1
fi

chmod +x "${TARGET_PATH}.tmp"
mv -f "${TARGET_PATH}.tmp" "$TARGET_PATH"

cat <<EOF > "${DESKTOP_DIR}/honest.desktop"
[Desktop Entry]
Name=HONEST
Comment=Real-time open-source AI assistant and teleprompter
Exec=${TARGET_PATH}
Terminal=false
Type=Application
Categories=Development;Education;Utility;
EOF

echo "HONEST installed at ${TARGET_PATH}"
echo "Run 'honest' (ensure ~/.local/bin is in your PATH) or launch HONEST from your application menu."
