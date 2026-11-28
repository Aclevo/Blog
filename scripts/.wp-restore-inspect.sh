#!/usr/bin/env bash
# Read-only inspection/copy of a disk image's LVM root.
# Mounts with no journal replay so the image is never written to.
set -uo pipefail

IMG=/run/media/ob/TheDrive/Backup/nh118-2026_03_07-00_34_25.img
OUT=/home/ob/.config/freebuff-desktop/local-projects/82ae6576-c951-4e1b-bfed-4a7aeb170c89/import
OFF=2150629376          # p3 start + pe_start: LVM data area of ubuntu-lv
SIZE=66567798784        # 15871 extents * 4 MiB
MNT=/mnt/wprestore

mkdir -p "$OUT" "$MNT"
DEV=$(losetup -f --show -r --offset "$OFF" --sizelimit "$SIZE" "$IMG") || { echo "losetup FAILED"; exit 1; }
cleanup() { umount "$MNT" 2>/dev/null; losetup -d "$DEV" 2>/dev/null; }
trap cleanup EXIT

echo "loop=$DEV"; file -s "$DEV"
mount -o ro,noload "$DEV" "$MNT" 2>/dev/null || mount -o ro,norecovery "$DEV" "$MNT" 2>/dev/null || {
  echo "MOUNT FAILED (filesystem type above)"; exit 1; }
echo "mounted read-only"

echo "== os =="; head -3 "$MNT/etc/os-release" 2>/dev/null
echo "== root =="; ls "$MNT" 2>/dev/null | tr '\n' ' '; echo
echo "== var/www =="; ls -la "$MNT/var/www" 2>/dev/null | head -8
echo "== wp-config.php =="; find "$MNT" -maxdepth 6 -name wp-config.php 2>/dev/null | head -5
echo "== wp-content dirs =="; find "$MNT" -maxdepth 7 -type d -name wp-content 2>/dev/null | head -5
echo "== mysql =="; ls "$MNT/var/lib/mysql" 2>/dev/null | head -10; du -sh "$MNT/var/lib/mysql" 2>/dev/null
echo "== version file =="; cat "$MNT/var/lib/mysql/mysql_upgrade_info" 2>/dev/null | head -2
echo "== dumps / archives =="; find "$MNT" -maxdepth 8 \( -name '*.sql' -o -name '*.sql.gz' -o -name '*.wpress' -o -iname '*backup*.zip' \) -size +100k 2>/dev/null | head -10
echo "== sizes =="; du -sm "$MNT"/var/www "$MNT"/var/lib/mysql 2>/dev/null

# Copy only what is needed, and only when it plausibly fits.
WEBMB=$(du -sm "$MNT/var/www" 2>/dev/null | cut -f1); WEBMB=${WEBMB:-0}
DBMB=$(du -sm "$MNT/var/lib/mysql" 2>/dev/null | cut -f1); DBMB=${DBMB:-0}
if [ "$WEBMB" -gt 0 ] && [ "$WEBMB" -lt 4000 ]; then
  tar -C "$MNT" -czf "$OUT/www.tar.gz" var/www && echo "copied www (${WEBMB} MB)"
fi
if [ "$DBMB" -gt 0 ] && [ "$DBMB" -lt 4000 ]; then
  tar -C "$MNT" -czf "$OUT/mysql.tar.gz" var/lib/mysql && echo "copied mysql (${DBMB} MB)"
fi
ls -lh "$OUT" 2>/dev/null
