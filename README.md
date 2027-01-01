# Bucket List Bingo

A bingo card of 24 things to do this year, for family and friends. Color in a square when you've done it, and see how everyone else is getting on.

## Features

- **A card per year**: write 24 goals straight on the card, then cut it up and shuffle it. Older cards are kept.
- **Color it in**: a finished square gets colored in with your own pencil. Add the date, the story and photos. Bingos get a ring around them.
- **Everyone**: a race between everyone's pencils, and a corkboard with a polaroid of everything that was done.
- **Scratch art**: pick the toothpick instead of a pencil for a dark look, where you scratch off the squares to reveal the colors.
- **Printing**: print a card as it is, or blank to color in by hand.
- **No passwords**: everyone signs in with a personal link, on as many devices as they like.

## Quick Start

### 1. Install Python and Node.js

Make sure you have Python 3.8 or higher and Node.js 24 installed. Check with:
```bash
python --version
node --version
```

### 2. Install Dependencies

Open a terminal in this folder and run:
```bash
pip install -r requirements.txt
cd frontend
npm ci
npm run build
cd ..
```

Run the `npm` commands again whenever the frontend changes.

### 3. Run the Server

Start the Flask server:
```bash
python app.py
```

You should see:
```
* Running on http://0.0.0.0:5000
```

### 4. Access the Application

Open your browser and go to:
```
http://localhost:5000
```

### 5. Sign In

Players sign in with a personal link. Make yourself the first player and admin:
```bash
python make_admin.py "Your Name" --new
```

Open the link it prints after `http://localhost:5000`. Then use "Invite someone" on the Everyone page to make links for everyone else. To make an existing player the admin, leave out `--new`.

## Upgrading

The app updates an older database by itself when it starts. Keep a copy of `instance/bingo.db` before upgrading.

## Accessing from Other Devices

### On Your Local Network

1. Find your computer's IP address:
   - **Windows**: Open Command Prompt and run `ipconfig`, look for "IPv4 Address"
   - **Mac/Linux**: Open Terminal and run `ifconfig` or `ip addr`

2. On other devices (phones, tablets, other computers), open a browser and go to:
   ```
   http://YOUR_IP_ADDRESS:5000
   ```
   For example: `http://192.168.1.100:5000`

### Hosting on the Internet

To make this accessible from anywhere (not just your local network), you can deploy it to:

- **PythonAnywhere** (Free tier available): https://www.pythonanywhere.com/
- **Render** (Free tier available): https://render.com/
- **Heroku** (Paid): https://www.heroku.com/
- **Your own server** with a static IP

## How to Use

1. **Make your card**: open your personal link and tap "Start writing". It saves as you write, and you can paste a list of goals.
2. **Shuffle it**: when all 24 are written, tap "Cut it up", give the pile a stir and lay the squares out. That is the order for the whole year.
3. **Color in squares**: tap a square when you've done it, and add the date, the story and photos if you like.
4. **Look at Everyone**: see who is ahead, tap a player to see their card, or tap a polaroid to read its story.
5. **Below your card**: print it, start over, sign in on another device, sign out, or pick another pencil.

Admins also have "New link" and "Delete" under each player, and "Invite someone" below the race.

## Install as an App

On Android, open the site in Chrome and choose **Install app** from the menu (it may say **Add to Home screen**). It gets its own icon and opens without the address bar. On iPhone, use **Share > Add to Home Screen** in Safari. This needs the site to be on HTTPS.

The icons are drawn by `frontend/scripts/icons.mjs`, with the same pencil marks as the app.

## Project Structure

```
bucket_list_bingo/
├── app.py                        # Flask application with API endpoints
├── models.py                     # Database models (Users, BingoData, Progress, Photos)
├── auth.py                       # Signing in with personal links, and who may change what
├── make_admin.py                 # Command that makes the first link
├── photos.py                     # Storing and serving photos
├── validation.py                 # Checks on API requests
├── config.py                     # Configuration settings
├── requirements.txt              # Python dependencies
├── README.md                     # This file
├── migrations.py                 # Updates older databases when the app starts
├── tests/                        # Backend tests (pytest)
├── instance/
│   └── bingo.db                 # SQLite database (created automatically)
└── frontend/                     # React app, built with Vite
    ├── public/                  # Icons and the web app manifest
    ├── scripts/                 # Draws the app icons
    └── src/                     # The app. docs/redesign.md explains the design and the folders
```

## API Endpoints

See [docs/api.md](docs/api.md).

## Database

The application uses SQLite (stored in `instance/bingo.db`) with these tables:

- **users** - Players (name, pencil color, whether they are an admin)
- **bingo_data** - Bingo card items, one row per user and year (items as JSON)
- **progress** - Progress on each card, one row per user and year, including:
  - Marked cells (which items are completed)
  - Randomization status
  - Cell details (completion dates, notes, URLs of photos) stored as JSON
- **photos** - The photos and their thumbnails
- **links**, **devices** - Personal links and signed-in devices, as hashes

## Troubleshooting

### Port 5000 already in use?

Change the port in `app.py`:
```python
app.run(debug=debug, host='0.0.0.0', port=5001)  # Change to 5001 or any available port
```

### Can't connect from another device?

1. Make sure your firewall allows connections on port 5000
2. Verify both devices are on the same network
3. Try using your computer's IP address instead of `localhost`

### Database errors?

Don't delete `instance/bingo.db`: it holds everyone's cards, stories and photos. Stop the server, copy the file somewhere safe, and read the error the server prints when it starts. If the file is damaged, put back a backup. On the live server, backups are made before every deploy: see [deploy/README.md](deploy/README.md).

### Database getting too large?

Photos are stored in the database, so that one file holds everything there is to back up. They are compressed before upload (max 1200px width, 80% quality), and are deleted along with their square, card or user.

## Development

### Frontend

With Flask running on port 5000, start the dev server in a second terminal:
```bash
cd frontend
npm run dev
```

Open http://localhost:5173. Changes show up as you save, and API calls go to Flask. Run `npm test` for the unit tests.

### Backend tests

```bash
pip install pytest
python -m pytest
```

### Debug Mode

Debug mode is off by default. To turn it on for local development, set `FLASK_DEBUG=1` before running `python app.py`. Never use it on a public server.

### Deployment

Pushes to `master` are tested and deployed by GitHub Actions. See [deploy/README.md](deploy/README.md).

### Secret Key

For production, set a secure secret key as an environment variable:
```bash
export SECRET_KEY="your-super-secret-random-key-here"
```

## Credits

Built with Flask, SQLAlchemy, React and lots of family fun! 🎉
