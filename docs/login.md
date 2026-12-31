# Login options

Status: a choice to make, nothing built. Written 2026-12-31.

Today anyone who can reach the site can edit or delete any card, and see every photo. This compares three
ways to fix that for a group of family and friends.

## The options

| | 1. Personal link | 2. PIN | 3. Email and password |
|---|---|---|---|
| Signing in | Open your own link once per device | Pick your name, type 6 digits | A normal login page |
| To remember | Nothing | A PIN | A password |
| Existing players claim their card | You send each player their link | You give each player a first PIN | You invite each by email |
| New phone | Show a link or QR code on the old one, or ask you | Type the PIN | Log in |
| Forgotten | You make a new link, and the old one stops working | You reset the PIN | Reset by email |
| Main weakness | Whoever has the link is that player | Can be guessed, so it needs a limit on tries | Weak or reused passwords |
| Server needs | Nothing new | Nothing new | An email service and its key |
| Work | Small | Small to medium | Largest |

Emailed magic links are a variant of 3: no passwords, but the same email service, and a trip to the inbox on
each new device.

## Recommendation: personal links

You already know everyone and message them, so a link is the easiest thing to send and the hardest to get
wrong. It can't be guessed, there is nothing to forget, and it is also how friends get invited: one link
creates their player. A "real login page" would exist, but it would only say "open your link, or ask for a new one".

Choose a PIN instead if people often use a shared or borrowed device, where typing something is easier than
finding a message. Passwords only pay off if strangers will sign up.

How it would work:

- **Claiming.** You are the one admin. The app gives you a link for each existing player. The first one, yours,
  comes from a command on the server. Opening a link shows "Continue as Sam" with a button, so a chat app that
  previews the link doesn't use it.
- **Until a player opens theirs**, their card is there and visible, but only you can edit it.
- **Staying signed in.** A cookie, for a year. A new link signs out that player's devices.
- **Database.** One table for links and one for signed-in devices, both storing hashes, so a backup holds
  nothing that can be used to sign in. Added by the startup migration.
- **API.** Every change checks that the card is yours or that you are the admin. Requests from other
  websites, which the API accepts today, are turned off.

## What others can see

This is the same choice for all three. Recommended: signed-in players see every card, photo and note, as now,
and only edit their own. Signed-out visitors see nothing, as the photos are of family. The cost is that a card can't
be shown to someone outside the group without inviting them.

## What to decide

1. Which option?
2. Is it right that visitors who aren't signed in see nothing?
