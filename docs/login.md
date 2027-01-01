# Login

Status: personal links, chosen and built on 2026-12-31. The code is in [auth.py](../auth.py), and
[api.md](api.md#signing-in) has the endpoints.

## How it works

- Each player has a personal link, and opens it once on each device. The device then stays signed in for a year.
- Signed-in players see every card, photo and note, and change only their own. Signed-out visitors see nothing,
  as the photos are of family.
- Admins can change every card, invite and delete players, and make links. The first admin's link comes from
  `make_admin.py` on the server.
- For another device, a player uses "Add a device", which makes a link that works for an hour.
- If a link gets lost or into the wrong hands, an admin makes a new one. The old one stops working and that player's
  devices are signed out.

Whoever has a player's link is that player. That is the price of having nothing to remember.

## Why it is built this way

- The token comes after a `#`, which browsers don't send. So it isn't in server logs, and chat apps that preview
  links don't see it.
- Only hashes of tokens are stored, so a database backup can't be used to sign in.
- Requests from other websites are refused: the cookie is `SameSite=Lax`, and the API no longer allows other origins.
- Every new API route needs a signed-in device by default, and a change needs the owner or an admin.

## What else was considered

| | PIN | Email and password |
|---|---|---|
| Signing in | Pick your name, type 6 digits | A normal login page |
| Good for | Shared or borrowed devices | Sign-ups by strangers |
| Against it | Can be guessed, so it needs a limit on tries, and has to be remembered | Needs an email service, and is the most work |

## Going live

Everyone is signed out at once, so do these right after the deploy:

1. On the server: `docker exec bingo-web-1 python make_admin.py "Your Name"`, with `--new` if you aren't a player yet.
2. Open the link it prints after the site's address.
3. On the Everyone page, use "New link" for each player and send it to them.

Going back to a release from before this one opens the site to everyone again. Links and devices are kept.
