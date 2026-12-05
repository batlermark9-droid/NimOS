#!/usr/bin/env bash
# Builds the NimOS ISO with Arch's official tool (archiso). Run on Arch or in an archlinux container (as root).
# Output: out/nimos-<date>-x86_64.iso
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUT="${OUT:-$HERE/out}"
WORK="${WORK:-/tmp/nimos-work}"
PROFILE="${PROFILE:-/tmp/nimos-profile}"
RELENG="${RELENG:-/usr/share/archiso/configs/releng}"
DRYRUN="${NIM_DRYRUN:-0}"

echo "==> Starting from Arch's official profile: $RELENG"
[[ -d $RELENG ]] || { echo "releng profile not found (is archiso installed?)"; exit 1; }
rm -rf "$PROFILE" "$WORK"
mkdir -p "$OUT"
cp -r "$RELENG" "$PROFILE"
AR="$PROFILE/airootfs"

# Inside containers pacman's download sandbox can fail; turn it off when supported
if [[ -f /.dockerenv && $DRYRUN != 1 ]] && pacman -S --help 2>&1 | grep -q -- '--disable-sandbox'; then
    grep -q '^DisableSandbox' /etc/pacman.conf || sed -i '/^\[options\]/a DisableSandbox' /etc/pacman.conf
    grep -q '^DisableSandbox' "$PROFILE/pacman.conf" || sed -i '/^\[options\]/a DisableSandbox' "$PROFILE/pacman.conf"
fi

echo "==> Branding"
sed -i -E \
    -e 's/^iso_name=.*/iso_name="nimos"/' \
    -e 's/^iso_label="ARCH_/iso_label="NIMOS_/' \
    -e 's/^iso_publisher=.*/iso_publisher="NimOS"/' \
    -e 's/^iso_application=.*/iso_application="NimOS Live and Installer"/' \
    "$PROFILE/profiledef.sh"
grep -rlI 'Arch Linux' "$PROFILE/grub" "$PROFILE/syslinux" "$PROFILE/efiboot" 2>/dev/null \
    | xargs -r sed -i 's/Arch Linux/NimOS/g'

echo "==> Networking: NetworkManager (nmtui) instead of networkd + iwd"
rm -f "$AR"/etc/systemd/network/20-*.network
rm -f "$AR/etc/systemd/system/multi-user.target.wants/iwd.service" \
      "$AR/etc/systemd/system/multi-user.target.wants/systemd-networkd.service" \
      "$AR/etc/systemd/system/sockets.target.wants/systemd-networkd.socket" \
      "$AR/etc/systemd/system/network-online.target.wants/systemd-networkd-wait-online.service" \
      "$AR/etc/systemd/system/dbus-org.freedesktop.network1.service"
rm -rf "$AR/etc/systemd/system/systemd-networkd-wait-online.service.d"
mkdir -p "$AR/etc/systemd/system/multi-user.target.wants"
ln -sf /usr/lib/systemd/system/NetworkManager.service "$AR/etc/systemd/system/multi-user.target.wants/NetworkManager.service"
ln -sf /usr/lib/systemd/system/NetworkManager-dispatcher.service "$AR/etc/systemd/system/dbus-org.freedesktop.nm-dispatcher.service"

echo "==> NimOS files and packages"
cp -a "$HERE/airootfs/." "$AR/"
sed -e 's/#.*//' "$HERE/mkarchiso/packages.txt" | tr -s ' \t' '\n' | sed '/^$/d' >> "$PROFILE/packages.x86_64"

# make our scripts executable inside the ISO
permfile="$(mktemp)"
for f in "$HERE"/airootfs/usr/local/bin/*; do
    printf '  ["/usr/local/bin/%s"]="0:0:755"\n' "$(basename "$f")" >> "$permfile"
done
sed -i "/^file_permissions=(/r $permfile" "$PROFILE/profiledef.sh"
rm -f "$permfile"
bash -n "$PROFILE/profiledef.sh"

if [[ $DRYRUN == 1 ]]; then
    echo "==> Dry run: profile prepared at $PROFILE (not building)"
    exit 0
fi

echo "==> Building the ISO (this takes a while)"
mkarchiso -v -w "$WORK" -o "$OUT" "$PROFILE"
ls -lh "$OUT"/*.iso
