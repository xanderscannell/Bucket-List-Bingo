# API

JSON in and out, under `/api`.

Everything needs a signed-in device, apart from `/api/health` and `/api/session`. Players see everything, and change
only their own cards and color. Admins can change anything. See [Signing in](#signing-in).

A player has at most one card per year. A card belongs to a player and a year, so its address is
`/api/users/<user_id>/cards/<year>`.

| Request | Does | Returns |
|---|---|---|
| `GET /api/session` | Says who is signed in | `{user, isAdmin}` |
| `POST /api/session/preview` | Says whose link this is | `{name}` |
| `POST /api/session` | Signs this device in with a link | `{user, isAdmin}` |
| `DELETE /api/session` | Signs this device out | `{user, isAdmin}` |
| `GET /api/users` | Lists the players | List of players |
| `POST /api/users` | Creates a player, with a first card if `year` is given. Admins only | 201, `{user, card}` |
| `GET /api/users/<user_id>` | Gets a player | Player |
| `PATCH /api/users/<user_id>` | Changes the pencil color | Player |
| `DELETE /api/users/<user_id>` | Deletes a player and everything of theirs, every year. Admins only, and not themselves | 204 |
| `POST /api/users/<user_id>/link` | Makes a player's link, ends earlier ones and signs out their devices. Admins only | 201, `{path}` |
| `POST /api/users/<user_id>/device-link` | Makes a link for one more device, which works for an hour | 201, `{path}` |
| `GET /api/cards?year=2027` | Gets everyone's cards for a year | List of cards |
| `GET .../cards/<year>` | Gets a card | Card |
| `PUT .../cards/<year>` | Creates the card, or changes its items | Card |
| `DELETE .../cards/<year>` | Deletes a card. The player stays | 204 |
| `POST .../cards/<year>/shuffle` | Shuffles the card and unlocks marking. Once only | Card |
| `POST .../cards/<year>/reset` | Unmarks everything and deletes dates, notes and photos | Card |
| `PUT .../cards/<year>/squares/<index>` | Completes a square, or edits it | Card |
| `DELETE .../cards/<year>/squares/<index>` | Unmarks a square and deletes its details | Card |
| `GET /api/activity/feed?year=2027` | Lists completed squares, newest first. Without `year`: all years | List of activities |
| `GET /api/photos/<photo_id>` | Gets a photo as uploaded | Image |
| `GET /api/photos/<photo_id>/thumb` | Gets it as a JPEG that fits in 480 x 480 | Image |
| `GET /api/health` | Checks that the app can read its database | `{"status": "ok"}` |

Every change to a card returns the whole card, so a client can replace its copy with the response.

Any path outside `/api/` and `/static/` returns the app's page, so client-side routes work.

## Player

```json
{
  "id": "user_77c99958274b4410ac75d74a731f978b",
  "name": "Sam",
  "color": "cobalt",
  "joined": true,
  "years": [2026, 2027],
  "createdAt": "2026-12-31T22:21:43.251751"
}
```

- `color` is `tomato`, `cobalt`, `grass`, `marigold`, `bubblegum` or `violet`. Players can share one.
- `joined` is false until the player has signed in on a device.
- `years` are the years the player has a card for.
- Times are UTC, without a time zone in the text.

## Card

```json
{
  "userId": "user_77c99958274b4410ac75d74a731f978b",
  "userName": "Sam",
  "color": "cobalt",
  "year": 2027,
  "items": ["Goal 1", "Goal 2", "... 24 in all"],
  "draft": false,
  "randomized": true,
  "markedCells": [3],
  "cellDetails": {
    "3": {
      "date": "2027-02-14",
      "notes": "Fell twice",
      "photos": ["/api/photos/c04c758e596c40679c773ba30220620e"]
    }
  },
  "updatedAt": "2026-12-31T22:21:43.325855"
}
```

- `items` has 24 texts. The free centre isn't one of them, so index 12 is the square after the centre.
  `markedCells`, `cellDetails` and `squares/<index>` all use these indexes, 0 to 23.
- `draft` is true while any item is empty.
- `randomized` is true once the card has been shuffled. Squares can only be completed after that.
- `cellDetails` can lack a marked square: some from before details existed have none. `date` can be null.
- A thumbnail is the photo's URL plus `/thumb`. Photo URLs never change content, and browsers cache them for a year.

A card goes through three stages:

1. **Draft or ready**: `PUT` the items as often as you like, with `""` for those not written yet.
2. **Shuffled**: `POST .../shuffle`. It returns 409 if an item is empty or the card was shuffled before.
3. **In play**: complete squares. `PUT` can still fix the text of an item, but can't empty one. It doesn't move marks.

## Signing in

A personal link looks like `/join#<token>`. The endpoints that make one return that as `path`, once: only a hash is kept.

1. On `/join`, read the token from `location.hash` and ask whose it is: `POST /api/session/preview` with
   `{"token": "..."}` returns `{"name": "Sam"}`.
2. Show "Continue as Sam". On a click, `POST /api/session` with the same body. The response sets a cookie that scripts
   can't read and the browser sends by itself, and it lasts a year. Then take the token out of the address bar.

A link that doesn't work gets a 404. Links can be used more than once.

At the start, `GET /api/session` returns 200 either way:

```json
{"user": {"id": "user_77c9...", "name": "Sam", "...": "..."}, "isAdmin": false}
```

`user` is null on a device that isn't signed in. Any other request from it gets a 401, also when a new link has just
signed the device out.

## Requests

### Create a player

`POST /api/users`

```json
{"userName": "Sam", "color": "cobalt", "year": 2027, "items": ["Goal 1", "..."]}
```

Only `userName` is required. Without `color` the player gets the one that is used least. Without `year` there
is no card, and `card` is null. Without `items` the card is an empty draft.

```json
{"user": {"id": "user_77c9...", "name": "Sam", "...": "..."}, "card": {"year": 2027, "draft": false, "...": "..."}}
```

### Change the color

`PATCH /api/users/<user_id>` returns the player.

```json
{"color": "violet"}
```

### Save the items

`PUT /api/users/<user_id>/cards/2027` returns the card. Always send all 24.

```json
{"items": ["Learn to juggle", "", "", "... 24 in all"]}
```

### Shuffle

`POST /api/users/<user_id>/cards/2027/shuffle` returns the card in its new order. No body is needed.

```json
{"items": ["Goal 7", "Goal 2", "..."], "again": true}
```

- `items` is for a client that has chosen the order itself. It must hold exactly the card's items.
- `again` allows another shuffle, and clears the progress. The current UI uses it in developer mode.

### Complete or edit a square

`PUT /api/users/<user_id>/cards/2027/squares/3` returns the card.

```json
{
  "date": "2027-02-14",
  "notes": "Fell twice",
  "photos": ["/api/photos/c04c758e596c40679c773ba30220620e", "data:image/jpeg;base64,/9j/4AAQ..."]
}
```

- Every field is optional, but the request replaces all of the square's details: a field left out is emptied.
- `photos` is the full list, in order. A photo already on this square is sent as its URL, and a new one as a
  data URL (JPEG, PNG, WebP or GIF). Photos left out are deleted.
- Scale photos down before sending, for example to 1200px. Photos are stored exactly as sent, including any
  location a camera wrote into them. Redrawing on a canvas, as `compressImage` does, removes it.
- Two devices completing different squares at once don't affect each other. On the same square, the last one wins.

### Activity

`GET /api/activity/feed?year=2027`. Squares without a date are left out.

```json
[
  {
    "userId": "user_77c99958274b4410ac75d74a731f978b",
    "userName": "Sam",
    "color": "cobalt",
    "year": 2027,
    "cellIndex": 3,
    "itemText": "Goal 4",
    "date": "2027-02-14",
    "notes": "Fell twice",
    "photos": ["/api/photos/c04c758e596c40679c773ba30220620e"],
    "photoThumbnail": "/api/photos/c04c758e596c40679c773ba30220620e/thumb"
  }
]
```

`photoThumbnail` is null if there are no photos.

## Errors

```json
{"error": "This card has already been shuffled"}
```

| Status | Means |
|---|---|
| 400 | Something in the request isn't valid. `error` says what |
| 401 | This device isn't signed in |
| 403 | Someone else's card, or something only an admin can do |
| 404 | No such player, card, square, photo or path |
| 409 | Not possible at this stage of the card: shuffling a draft or a shuffled card, or completing a square before the shuffle |
| 413 | The request is over 32 MB |

Limits: names 100 characters, items 200, notes 5000, 20 photos per square, years 2000 to 2100. Text is trimmed.
