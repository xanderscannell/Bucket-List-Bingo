# Redesign plan

Status: steps 1 to 7 are done on the `redesign` branch. Printing and clean-up (step 8) are done too. What is left is trying it on a real phone, and releasing it. Written 2026-12-31.

## The idea

**The year starts in pencil, and living it colours it in.**

A new card is a graphite drawing on white paper with no colour on it. Each player owns one coloured pencil. Finishing an item scribbles that square in with the player's colour, so by December a good year is a loud page and a quiet year is a pale one. Colour is the score.

This keeps the boldness in one place. The app itself is only paper and graphite; every bit of colour on screen is something a person did, or whose card you are looking at.

The current look (cream, kraft, terracotta, Caveat) goes. It is the stock version of "scrapbook".

## Design language

### Colour

| Name | Hex | Job |
| --- | --- | --- |
| Drawing paper | `#F4F6F3` | Every sheet. A cool white, not cream |
| Graphite | `#2A2C31` | All text, grid lines, controls |
| Tomato | `#E23D28` | Player pencil |
| Cobalt | `#2457D6` | Player pencil |
| Grass | `#1F8A4C` | Player pencil |
| Marigold | `#F2A900` | Player pencil |
| Bubblegum | `#E0569B` | Player pencil |
| Violet | `#7446C7` | Player pencil |

- The desk behind the paper is filled with the colour of whoever's card is open. Moving from your card to a friend's changes the whole screen from cobalt to tomato.
- Players choose their pencil. Today the colour is a hash of the name, with four possibilities, so collisions are common. With more than six players, colours repeat and the name tells them apart.
- Under text, a scribble covers at most about 55% of the paper. At that coverage graphite text has at least 5.3:1 contrast on all six colours. At full coverage cobalt and violet drop to 2.3:1. Strokes go around the words, so this only matters in a square whose words leave little room: those get a faint pass behind the text.
- Marigold is too light for text or thin lines on white (1.8:1). It fills areas, and graphite does the outlining.
- Dark mode is scratch art: a black coating over rainbow foil. The last "pencil" is a toothpick, which switches this device to it; picking a pencil switches back. It is a choice of the person looking, so others still see your pencil color.
  - `scratch/Foil.jsx` puts one sheet of foil between the marks in hand ink and everything printed, so the colors run on from square to square.

### Two inks

Everything on the sheet is in one of two inks, and both looks share the split. `inks.js` is the list; changing a word there moves that part to the other ink in both looks.

| Ink | What it is | Paper | Scratch art |
| --- | --- | --- | --- |
| Print | What came on the sheet | Graphite | White |
| Hand | What a person made | Their pencil | Rainbow foil |

Hand is the player's name in the title, the tally, the shading of finished squares, the ring around a bingo, and the main button. Everything else is print, including the year, the grid and the words in the squares: 24 colored items would drown out the finished ones. Marigold is too light for letters and thin lines (1.8:1), so those use a darker one, `#b87c00` (3.3:1).

The name is drawn in bubble letters: a pen outline, then one zigzag bouncing from edge to edge down each part of a letter. `lettering/` traces the letters of our own font and makes real strokes from them, so no two letters repeat, any name works, and the name is written again when the player picks up another pencil. The style comes from Cabin Sketch.

### Type

One variable family, **Shantell Sans** (open licence, drawn from an artist's own marker lettering), in two voices. It has axes for bounce and informality as well as weight.

| Voice | Setting | Used for |
| --- | --- | --- |
| People | Loose: bounce and informality up | Items, notes, names: whatever a person wrote |
| App | Calm: both at zero | Buttons, dates, labels, help |

You can always tell what a friend wrote from what the software says. The card's title is the one very large, very heavy piece of lettering.

### Motion

Two kinds of thing move, and each has its own physics:

| | Drawn things | Paper things |
| --- | --- | --- |
| What | Scribbles, circles, lines, tallies, lettering | Cards, photos, sheets, cut squares |
| How | Spread evenly, a stroke at a time, about 50 a second. Long single lines grow along their length | Smooth, with weight: springs, a slight tilt, a settle |
| Never | Fade in or scale up | Glow, blur, float |

Strokes were first drawn in steps of 12 per second, like hand-drawn animation. That was dropped for smooth drawing. What keeps it from feeling like software is that real strokes are made in order, without easing. In shading every line takes the same time, whatever its length and also when words split it, as in the first study: at one pencil speed it rushed through the corners and felt restless.

Where the energy goes:

| Moment | How often | Motion |
| --- | --- | --- |
| Shuffle a new card | Once a year | Full show: the card is cut into squares, tossed, and laid back down |
| Bingo | Up to 12 a year | The pencil rings all five squares in one loop. It breaks off at words in its way, which happens on diagonals. A strike-through would cover the words |
| Finish an item | Up to 24 a year | The square scribbles in |
| Switch cards, open a square | Daily | Quick paper move, under 300ms |
| Navigate, type, scroll | Constantly | None |

No confetti, and nothing moves by itself while you read. With reduced motion on, marks simply appear finished.

### Avoiding kitsch

No fake wood, torn edges, coffee stains, spiral binding or curled corners. The corkboard is the one exception, with its tacks: it is drawn flat with an outline, like the pencils, not as a photo of cork. Paper is flat colour plus a little grain. Hand-drawn wobble goes on marks people make, not on every button and border.

## Screens

Five views and a fullscreen modal become two places and one ritual.

**1. My card** (home). The card is nearly the whole screen. Tapping a square lifts it into a sheet with its story, date and photos.

```
desk in player's colour
+--------------------------+
| Sam's 2027               |
| +----+----+----+----+----+
| |    |////|    |    |    |
| +----+----+----+----+----+
| |    |    |////|    |////|
| +----+----+----+----+----+
| |    |    |FREE|    |    |
+--------------------------+
  My card   Everyone
```

**2. Everyone.** A race between pencils, on one sheet. Replaces Overview, Switch User, Players and the fullscreen card.

- Each player's pencil has drawn a line: one step for every square, and a loop at each bingo, where it happened. The pencil gets shorter as it is used. Their small card is beside it, and what they did last is below.
- The race is drawn once after the app is opened. Later visits only draw new squares.
- Most squares is first, then most bingos. The desk takes the leader's colour, is striped if several are level, and is grey until someone has done something.
- A small card comes up and becomes the full sheet when it is opened, and goes back the same way (see `paper/blending.js`).
- Admins have "New link" and "Delete" under every other player, and "Invite someone" at the end.
- "Add a device" and "Sign out" are on your own card, above the pencils.

The tabs to go between screens stick out from behind the sheet, and on phones from the bottom of the screen.

**3. The year** is on the same page, below the race: a corkboard with a polaroid of everything that was done, the newest first. It replaces the activity feed (`board/`).

- Without a photo, the picture is the colored in square itself. More photos are more prints behind the first. The tack has the color of the player's pencil.
- A tap opens the story there and then, with all photos. Your own can be changed there too.
- It needs no request of its own: the race has loaded the cards already. Squares without a date aren't on it.
- It starts with the last 12. In scratch art the board is black.

**Making a card.** Replaces the 24-field form. You write straight into the blank grid, it saves as you go, and suggestions are there if you get stuck. When all 24 are filled, you cut it up and shuffle.

**Starting over** (`screens/StartOver.jsx`) is below a card, for its owner and admins: rub everything out, or delete the card. Both first say exactly what is lost. Squares with photos have a tiny print in their corner.

**Printing** (`print/`). "Print" is below every card, with two choices: as it is now, or blank, to color in by hand.

- The card is laid out again for one page that fits Letter and A4, and is always paper: scratch art would take a lot of black ink. Strokes print as sharp lines, without the grain.
- Long items get smaller letters instead of being cut off, up to the 200 characters there can be.
- Printing from the browser's menu gives the same card. Everyone can be printed that way too.

On phones, squares are taller than they are wide. The longest item on the real cards is 43 characters, which does not fit legibly in a 67px square.

## Architecture

```
frontend/src/
  ink/        Marks: scribble, ring, tally, grid. Path generators plus one <Mark> component
  lettering/  Names in sketched bubble letters, traced from our own font
  paper/      Desk, slips, photos, and a card moving between screens
  scratch/    The foil and glitter of scratch art
  ui/         Button, and a link to copy
  data/       API queries
  screens/    My card and what is on it, sign-in, tabs
  making/     Writing and shuffling a card
  everyone/   The race, and what admins do
  board/      The corkboard
  print/      Printed cards
  bingo.js    The rules, with their tests
  inks.js     Which parts are print and which are hand ink
  theme.js    Paper or scratch art
  tokens.css
```

**`ink/` is the core.** Each mark is generated from a seed made of the player and the square, so your scribble looks the same on every visit and on everyone's screen, and no two are alike. A generator is a plain function from seed and size to an SVG path, so it can be tested, and it also works in print. We write it ourselves: Rough.js makes a well-known generic sketchy look, and here the marks are the whole identity. The strokes go to the browser as one piece of SVG, not as React elements: a card has over 800, and making those froze the app when switching screens.

| Decision | Choice | Why |
| --- | --- | --- |
| Drawing | SVG strokes, no canvas or WebGL | Sharp at any size, prints, 25 squares is a small job |
| Paper movement | Motion | Springs, drag, and a card moving between screens |
| Data | TanStack Query | Screens can only flow into each other if their data is already there. Also lets friends' marks show up while you watch |
| Navigation | React Router | The phone's Back button works, and a card gets a link you can send. Flask needs a fallback route |
| Styles | CSS Modules plus tokens | Replaces the single 2,200-line file. No Tailwind or component kit: they would bring a look we then fight |
| Dialogs | Native `<dialog>` | Replaces the hand-made modals and every `alert()` and `confirm()` |
| Language | JavaScript, as now | TypeScript can come later |

## Backend changes this needs

1. **More than one year per player.** `bingo_data` and `progress` allow one row per user, so a player cannot have both a 2026 and a 2027 card. Today the only way to get a 2027 card is to delete the old one or create a second user. This matters now: it is December 31.
2. **Photos out of the card data.** Photos are base64 text inside `progress`. Every card load downloads that player's full photos, and Overview downloads everyone's. Photos need their own URLs, with thumbnails, before a photo-led Year screen or smooth transitions are realistic.
3. **Save one square at a time.** Marking an item sends the whole list of marked squares, so two devices can overwrite each other.
4. **Pencil colour** on the player.

The site also has no accounts: anyone who can reach it can edit or delete any card. The redesign does not depend on fixing that, but inviting friends beyond the family does.

## Order of work

1. **One square.** A study page with a card that scribbles in, a ring around a finished line, both type voices, and the six pencils. Judged on a real phone. Everything else depends on this feeling like a pencil and staying smooth, and it is cheap to redo here.
2. **Years and photos.** The backend changes above, with a migration tested on a copy of the live database.
3. **Foundation.** Tokens, `ink/`, `paper/`, routing, data.
4. **My card**, including the square sheet and the bingo ring.
5. **Making a card**, including the shuffle.
6. **Everyone.**
7. **The year**, as the corkboard on Everyone.
8. **Print and clean-up.** The dark look is already done.

If people will be filling in 2027 cards this week, do the years part of step 2 first.

What differs from the plan so far:

- The old views were removed in step 3 instead of step 8. `master` still has them, for reference.
- Motion isn't installed. Browser animations covered the slip and the shuffle, and the pile is a small simulation of our own in `making/pile.js`.
- The shuffle is in the player's hands: scissors cut the card up, they stir the face-down pile with a finger, and lay the squares out. Nothing is final until then. The server picks the order, so stirring is for fun and can't be used to cheat.
- Making a card lives in its own folder, `making/`.
- Motion still isn't needed. A card grows open in one of two ways, which `paper/blending.js` picks for each device. The browser's view transitions fade out the last page behind the card, but blend two pictures of the whole window in every frame: about 25 frames a second without a graphics card, as in the Claude app's browser pane. So a device without one, or where two switches in a row run below 45 frames a second, only moves the card (`paper/useFlight.js`). It tries again after 30 days.

Steps 3 to 8 stay on a `redesign` branch, because a push to `master` deploys. Steps 4 to 6 are the smallest version worth releasing.
