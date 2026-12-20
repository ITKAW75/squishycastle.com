#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "$0")"/.. && pwd)"
cd "$root"
arch=$(flatpak --default-arch)
test "$arch" = x86_64
id=com.squishycastle.SquishyCastle
branch=50
base="$(mktemp -d)"
work="$base/app"
assets="$work/files/share/squishy-castle"
out="$root/linux-out"
test -s offline/intro.webm && test -s offline/play/index.html && test -s offline/playroom/index.html
if find offline -type l | grep -q .; then echo "Only plain files allowed"; exit 1; fi
test ! -e offline/store
mkdir -p "$out" "$work/files/bin" "$work/files/share/applications" "$assets"
cp -R offline/. "$assets/"
rm -f "$assets/sw.js"
if grep -riEn --include='*.js' --include='*.html' '/store/|supabase[.]co|storeViewer' "$assets"; then exit 1; fi
install -Dm644 offline/icon-512.png "$work/files/share/icons/hicolor/512x512/apps/$id.png"
install -Dm644 offline/icon-192.png "$work/files/share/icons/hicolor/192x192/apps/$id.png"
install -Dm644 desktop-linux/$id.desktop "$work/files/share/applications/$id.desktop"
desktop-file-validate "$work/files/share/applications/$id.desktop"
install -Dm644 desktop-linux/$id.metainfo.xml "$work/files/share/metainfo/$id.metainfo.xml"
cc -std=c17 -O2 -Wall -Werror=implicit-function-declaration -Werror=incompatible-pointer-types -D_FORTIFY_SOURCE=2 -fstack-protector-strong -fPIE -pie -Wl,-z,relro,-z,now desktop-linux/main.c -o "$work/files/bin/squishy-castle" $(pkg-config --cflags --libs webkitgtk-6.0 gtk4 libsoup-3.0)
strip "$work/files/bin/squishy-castle"
cat >"$work/metadata" <<EOF
[Application]
name=$id
runtime=org.gnome.Platform/$arch/$branch
sdk=org.gnome.Sdk/$arch/$branch
EOF
flatpak build-finish --command=squishy-castle --share=ipc --socket=wayland --socket=fallback-x11 --socket=pulseaudio --device=dri "$work"
flatpak build-export "$base/repo" "$work" stable
file=SquishyCastle-x86_64.flatpak
flatpak build-bundle "$base/repo" "$out/$file" "$id" stable --runtime-repo=https://dl.flathub.org/repo/flathub.flatpakrepo
(cd "$out" && sha256sum "$file" > "$file.sha256" && du -h "$file")

