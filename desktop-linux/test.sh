#!/usr/bin/env bash
set -euo pipefail
id=com.squishycastle.SquishyCastle
(cd linux-out && sha256sum -c SquishyCastle-x86_64.flatpak.sha256)
flatpak --user remote-add --if-not-exists flathub https://dl.flathub.org/repo/flathub.flatpakrepo
flatpak --user install --noninteractive --assumeyes flathub org.gnome.Platform//50
flatpak --user install --noninteractive --assumeyes --bundle linux-out/SquishyCastle-x86_64.flatpak
installed="$(flatpak --user info --show-location "$id")/files/share/squishy-castle"
for file in play/index.html play/glove-{point,open,grip}.png; do
    test -s "$installed/$file"
    cmp "offline/$file" "$installed/$file"
done
echo "Installed play page and all three pointer images match the offline build."
flatpak --user info --show-permissions "$id" | tee permissions.txt
if grep -Eq 'shared=.*network|filesystems=' permissions.txt; then exit 1; fi
timeout 110 flatpak --user run --env=LIBGL_ALWAYS_SOFTWARE=1 --env=GSK_RENDERER=cairo --env=WEBKIT_DISABLE_COMPOSITING_MODE=1 "$id" --smoke-test | tee smoke.txt
grep -q SQUISHY_LINUX_SMOKE_PASS smoke.txt

