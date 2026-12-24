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
    curl --fail --silent --show-error --retry 3 --max-time 120 -o "$prev" https://raw.githubusercontent.com/ITKAW75/squishycastle.com/251d0024b526f9b8aafe34507324ef298c88f45b/download/SquishyCastle-x86_64.flatpak
    echo "97b4ad022aaf58d21d14eca0bc7c42b095f4baddbf208cbc5626096d042a94ff  $prev" | sha256sum -c -
    flatpak --user install --noninteractive --assumeyes --bundle "$prev"
    # A test-only driver waits for the previous game's asynchronous image decode
    # and click handlers, then verifies that starting a wave really saved a board.
    # WebKitGTK keys its persistent storage directory by executable name.
    driver="$(mktemp -d)"
    cc -std=c17 -O2 -DUPGRADE_SEED desktop-linux/main.c -o "$driver/squishy-castle" $(pkg-config --cflags --libs webkitgtk-6.0 gtk4 libsoup-3.0)
    legacy=(--filesystem="$driver:ro" --command="$driver/squishy-castle")
    timeout 110 flatpak --user run "${flags[@]}" "${legacy[@]}" "$id" --smoke-test | tee previous.txt
    grep -q SQUISHY_LINUX_SMOKE_PASS previous.txt
    # Open the previous Garden and let its own interface place and save Rosie.
    timeout 110 flatpak --user run "${flags[@]}" --env=SQUISHY_UPGRADE_CHECK=1 "${legacy[@]}" "$id" --smoke-test | tee previous-garden.txt
    grep -q SQUISHY_GARDEN_UPGRADE_PASS previous-garden.txt
    grep -q SQUISHY_LINUX_SMOKE_PASS previous-garden.txt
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

