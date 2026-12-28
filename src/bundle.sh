#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
mkdir -p out cache test
node art/assemble.cjs
node --check src/action.js
python3 src/build.py
# Stage outside synced folders, which may auto-attach Finder attributes to .app packages.
stage="$(mktemp -d "${TMPDIR:-/private/tmp}/WhipBuild.XXXXXXXX")"
root="$stage/鞭策Codex-换肤.app"
mkdir -p "$root/Contents/MacOS" "$root/Contents/Resources"
cp out/Codex-Whip.html "$root/Contents/Resources/stage.html"
cp src/Info.plist "$root/Contents/Info.plist"
/usr/bin/plutil -lint "$root/Contents/Info.plist"
cp art/skin-*.png "$root/Contents/Resources/"
cp art/Whip.icns "$root/Contents/Resources/Whip.icns"
if [ ! -x cache/Whip ] || [ src/Companion.swift -nt cache/Whip ]; then
 swiftc -module-cache-path "$PWD/cache" -target arm64-apple-macosx13.0 -O src/Companion.swift -o cache/Whip -framework AppKit -framework WebKit
fi
cp cache/Whip "$root/Contents/MacOS/Whip"
codesign --force --sign - --timestamp=none "$root"
codesign --verify --strict --verbose=2 "$root"
ditto -c -k --norsrc --keepParent "$root" out/Codex-Whip-Mac.zip
ditto --norsrc "$root" out/鞭策Codex-换肤.app
codesign --verify --verbose=2 out/鞭策Codex-换肤.app
# Only remove the bundle created in this invocation's temporary directory.
mv "$root" "cache/signed-${stage##*/}"
rmdir "$stage"
