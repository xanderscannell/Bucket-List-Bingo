#!/bin/bash
# Deploy one commit of master on the server. Run as root:
#
#   /opt/bingo/deploy.sh <full commit sha>
#
# GitHub Actions runs it over SSH as the key's forced command, which puts the
# sha in SSH_ORIGINAL_COMMAND. The installed copies of this script and of
# docker-compose.yml are used, not the ones in the checkout, so a push can
# change the app but not what runs as root. See deploy/README.md.
set -euo pipefail

REPO=/home/mike/git/Bucket-List-Bingo
APP_DIR=/opt/bingo
DATA_DIR=/var/lib/bingo
BACKUP_DIR=/var/backups/bingo
KEEP_BACKUPS=14
IMAGE=bucket-list-bingo

export BINGO_SOURCE="$REPO" BINGO_DATA_DIR="$DATA_DIR"

die() { echo "deploy: $*" >&2; exit 1; }
repo_git() { sudo -u mike git -C "$REPO" "$@"; }
compose() { docker compose -f "$APP_DIR/docker-compose.yml" "$@"; }
start() { compose up -d --no-build --wait --wait-timeout 90; }

backup_database() {
    local target
    target="$BACKUP_DIR/bingo_$(date +%Y%m%d_%H%M%S).db"
    mkdir -p "$BACKUP_DIR"
    chmod 700 "$BACKUP_DIR"
    # SQLite's backup API gives a consistent copy while the app is running.
    python3 - "$DATA_DIR/bingo.db" "$target" <<'PY'
import sqlite3, sys
source = sqlite3.connect(f"file:{sys.argv[1]}?mode=ro", uri=True)
target = sqlite3.connect(sys.argv[2])
source.backup(target)
if target.execute("PRAGMA integrity_check").fetchone()[0] != "ok":
    sys.exit("backup failed its integrity check")
PY
    echo "deploy: backed up database to $target"
    ls -1t "$BACKUP_DIR"/bingo_*.db | tail -n "+$((KEEP_BACKUPS + 1))" | xargs -r rm --
}

main() {
    local sha="${SSH_ORIGINAL_COMMAND:-${1:-}}"
    [[ "$sha" =~ ^[0-9a-f]{40}$ ]] || die "expected a full commit sha"

    exec 9>/run/lock/bingo-deploy.lock
    flock -w 600 9 || die "another deploy is still running"

    # Without this, the app would start with a new, empty database.
    [[ -s "$DATA_DIR/bingo.db" ]] || die "no database at $DATA_DIR/bingo.db"

    repo_git fetch --quiet origin master
    repo_git merge-base --is-ancestor "$sha" origin/master || die "$sha is not on master"
    [[ "$(repo_git branch --show-current)" == master ]] || die "the checkout is not on master"
    repo_git merge --ff-only "$sha"

    local has_previous=false
    if docker image inspect "$IMAGE:latest" >/dev/null 2>&1; then
        docker tag "$IMAGE:latest" "$IMAGE:previous"
        has_previous=true
    fi

    compose build
    backup_database

    if start; then
        docker image prune -f --filter "label=com.docker.compose.project=bingo" >/dev/null
        echo "deploy: $(repo_git log -1 --oneline) is live"
        return
    fi

    compose logs --tail 50 || true
    [[ "$has_previous" == true ]] || die "the new version failed, and there is no previous image"
    docker tag "$IMAGE:previous" "$IMAGE:latest"
    start || die "the new version failed, and so did the rollback"
    die "the new version failed; the previous one is running again"
}

main "$@"
