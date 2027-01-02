#!/bin/bash
# Back up the live database, and prune old backups. Run as root, by the cron
# job in deploy/bingo-backups.cron:
#
#   /opt/bingo/backup.sh [days to keep, default 14]
#
# The backups go beside the other apps' dumps, where HuronXC's pull-backups.ps1
# copies them off the server. It only takes files named <app>-<date>-<time>.dump,
# so that is the name here too, but these are plain SQLite databases.
#
# BACKUP_GROUP is the one group that can read them: the account that copies them.
set -euo pipefail

SOURCE=/var/lib/bingo/bingo.db
BACKUP_DIR=/var/backups/xc
KEEP_DAYS="${1:-14}"
GROUP="${BACKUP_GROUP:-xcbackup}"

target="$BACKUP_DIR/bingo-$(date +%Y%m%d-%H%M).dump"

# Written under a temporary name so a failed backup never looks like a good one.
umask 077
trap 'rm -f "$target.partial" "$target.partial-journal"' EXIT

# SQLite's backup API gives a consistent copy while the app is running.
python3 - "$SOURCE" "$target.partial" <<'PY'
import sqlite3, sys
source = sqlite3.connect(f"file:{sys.argv[1]}?mode=ro", uri=True)
target = sqlite3.connect(sys.argv[2])
source.backup(target)
if target.execute("PRAGMA integrity_check").fetchone()[0] != "ok":
    sys.exit("backup failed its integrity check")
if not target.execute("SELECT count(*) FROM users").fetchone()[0]:
    sys.exit("backup has no users in it")
target.close()
PY

chgrp "$GROUP" "$target.partial"
chmod 640 "$target.partial"
mv "$target.partial" "$target"

find "$BACKUP_DIR" -name 'bingo-*.dump' -mtime "+$KEEP_DAYS" -delete
echo "$target ($(du -h "$target" | cut -f1))"
