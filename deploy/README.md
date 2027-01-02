# Deployment

A push to `master` runs [deploy.yml](../.github/workflows/deploy.yml): it builds the
image, checks that the app works and keeps its data, then connects to the server over
SSH and runs `deploy.sh`. Pull requests only run the checks.

`deploy.sh` fast-forwards the server's checkout to the tested commit, builds the image,
backs up the database and starts the new container. If the container isn't healthy, it
goes back to the previous image and the workflow fails. A rollback doesn't restore the
database.

## On the server

| Path | Holds |
|---|---|
| `/home/mike/git/Bucket-List-Bingo` | Checkout the image is built from |
| `/opt/bingo` | Installed copies of `deploy.sh`, `backup.sh` and `docker-compose.yml` |
| `/etc/cron.d/bingo-backups` | Installed copy of `bingo-backups.cron` |
| `/var/lib/bingo/bingo.db` | Live database (directory owned by uid 10001) |
| `/var/backups/bingo` | The last 14 pre-deploy backups |
| `/var/backups/xc` | 14 days of nightly backups, beside the other apps' |

**Changes to `deploy.sh`, `backup.sh`, `bingo-backups.cron` or `docker-compose.yml` don't deploy themselves.** This is
deliberate: they run as root, so a push to the repo must not be able to change them.
Review the change, then install it as root:

```bash
cd /home/mike/git/Bucket-List-Bingo
install -d /opt/bingo
install -m 755 deploy/deploy.sh /opt/bingo/deploy.sh
install -m 755 deploy/backup.sh /opt/bingo/backup.sh
install -m 644 deploy/bingo-backups.cron /etc/cron.d/bingo-backups
install -m 644 docker-compose.yml /opt/bingo/docker-compose.yml
```

The deploy key's line in root's `authorized_keys` limits it to that script:

```
restrict,command="/opt/bingo/deploy.sh" ssh-ed25519 AAAA... bingo-deploy
```

## GitHub settings

Under Settings > Secrets and variables > Actions:

| Kind | Name | Value |
|---|---|---|
| Secret | `DEPLOY_SSH_KEY` | Private half of the deploy key |
| Variable | `DEPLOY_TARGET` | `user@host` |
| Variable | `DEPLOY_KNOWN_HOSTS` | The server's `known_hosts` line |
| Variable | `DEPLOY_ENABLED` | `true` to deploy; anything else runs only the checks |

## Common tasks

Run as root on the server.

```bash
docker logs --tail 50 bingo-web-1                              # logs
/opt/bingo/deploy.sh "$(sudo -u mike git -C /home/mike/git/Bucket-List-Bingo rev-parse HEAD)"   # redeploy
```

Everyone needs a personal link to sign in. This makes a player an admin and prints a link
for them (add `--new` if they aren't a player yet). Open it after the site's address, as in
`https://example.com/join#...`. An admin makes everyone else's links in the app, on the Everyone page.

```bash
docker exec bingo-web-1 python make_admin.py "Sam"
```

## Backups

Cron runs [backup.sh](backup.sh) every night at 03:55 UTC. It writes
`/var/backups/xc/bingo-<date>-<time>.dump`, a plain SQLite database in spite of its name,
and logs to `/var/log/bingo-backups.log`. The name and folder are what HuronXC's
`pull-backups.ps1` looks for: it copies the backups to a computer at home every day and keeps
90 days of them. See "Backups" in the HuronXC README.

`deploy.sh` also makes a backup before each deploy, which stays on the server.

To make one now, as root: `/opt/bingo/backup.sh`

To restore either kind (this replaces the live data):

```bash
docker stop bingo-web-1
install -o 10001 -g 10001 -m 600 <backup file> /var/lib/bingo/bingo.db
docker start bingo-web-1
```

## Schema changes

The app migrates its own database when it starts ([migrations.py](../migrations.py)), so a
deploy needs no extra step. The migration is one transaction: if it fails, the database is
unchanged, the container isn't healthy, and the deploy goes back to the previous image.

A rollback keeps the migrated database, so a migration must leave it usable by the
previous release. Test one on a copy of a backup before merging it.
