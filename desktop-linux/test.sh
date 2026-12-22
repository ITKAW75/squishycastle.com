#!/usr/bin/env bash
set -euo pipefail
id=com.squishycastle.SquishyCastle
(cd linux-out && sha256sum -c SquishyCastle-x86_64.flatpak.sha256)
flatpak --user remote-add --if-not-exists flathub https://dl.flathub.org/repo/flathub.flatpakrepo
flatpak --user install --noninteractive --assumeyes flathub org.gnome.Platform//50
flags=(--env=LIBGL_ALWAYS_SOFTWARE=1 --env=GSK_RENDERER=cairo --env=WEBKIT_DISABLE_COMPOSITING_MODE=1)
install_flags=()
if [[ "${GITHUB_ACTIONS:-}" == true ]]; then
    # The disposable runner exercises the previous published build before this one.
    prev="$(mktemp -d)/SquishyCastle-x86_64.flatpak"
    curl --fail --silent --show-error --retry 3 --max-time 120 -o "$prev" https://raw.githubusercontent.com/ITKAW75/squishycastle.com/c66915fbd40fe0ec702d7258a925ded9a36a4001/download/SquishyCastle-x86_64.flatpak
    echo "b810a7c0e9608323c0fb84ad9ac03fd0f7c9c771d444df3e9d799929d194a099  $prev" | sha256sum -c -
    flatpak --user install --noninteractive --assumeyes --bundle "$prev"
    timeout 110 flatpak --user run "${flags[@]}" "$id" --smoke-test | tee previous.txt
    grep -q SQUISHY_LINUX_SMOKE_PASS previous.txt
    install_flags+=(--reinstall)
    flags+=(--env=SQUISHY_UPGRADE_CHECK=1)
fi
flatpak --user install --noninteractive --assumeyes "${install_flags[@]}" --bundle linux-out/SquishyCastle-x86_64.flatpak
installed="$(flatpak --user info --show-location "$id")/files/share/squishy-castle"
test ! -e "$installed/sw.js"
diff -qr --exclude=sw.js offline "$installed"
echo "All installed game, Garden, and cursor files match the offline build."
flatpak --user info --show-permissions "$id" | tee permissions.txt
if grep -Eq 'shared=.*network|filesystems=' permissions.txt; then exit 1; fi
timeout 110 flatpak --user run "${flags[@]}" "$id" --smoke-test | tee smoke.txt
grep -q SQUISHY_LINUX_SMOKE_PASS smoke.txt
if [[ "${GITHUB_ACTIONS:-}" == true ]]; then grep -q SQUISHY_GARDEN_UPGRADE_PASS smoke.txt; fi

