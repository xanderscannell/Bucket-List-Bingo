# Bucket List Bingo - Flask Backend Edition

A family-friendly bucket list bingo application with Flask backend for multi-device sync!

## Features

- 🎯 **Create Custom Bingo Cards** - Add 24 personalized bucket list items
- 🎲 **Visual Randomizer** - Fun animated randomization of your bingo card
- 👥 **Multi-User Support** - Create and manage multiple users/family members
- 📸 **Completion Details** - Add photos, dates, and stories to completed items
  - Upload multiple photos per item
  - Record completion dates
  - Write notes and stories about your achievements
  - View others' completion details and photos
- 📊 **Statistics & Leaderboards** - Track progress with:
  - Items completed leaderboard
  - Bingos achieved leaderboard
  - Visual overview of all users' cards with photo indicators
  - Click any card to view in fullscreen
- 💾 **Automatic Sync** - Access your cards from any device on your network
- 🏆 **Bingo Detection** - Automatically counts rows, columns, and diagonals
- 🖨️ **Print Support** - Print your bingo cards

## What's New?

This version replaces localStorage with a Flask backend and SQLite database, enabling:
- ✅ Access your bingo cards from any device
- ✅ Automatic sync across all devices
- ✅ Centralized family data storage
- ✅ No more losing data when clearing browser cache
- ✅ Real-time statistics and leaderboards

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

That's it! Your family can now access the bingo app from any device on your local network.

## Migrating Data

### From localStorage (Old HTML Version)

If you have data from the old localStorage version:

1. Make sure the Flask server is running
2. Open the old HTML file (`bucket_list_bingo.html`) in your browser
3. Open `migrate_localStorage.html` in another tab
4. Follow the migration instructions on the page

### Updating Existing Database

If you're upgrading from an earlier version without the photos/stories feature, run the migration script:

```bash
python migrate_add_cell_details.py
```

This will add the necessary database column to support completion details without losing any existing data.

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

1. **Create a User** - Click "Create New Card" and fill in your name and 24 bucket list items
2. **Randomize** - Click the "Randomize!" button to shuffle your card (one-time only)
3. **Mark Progress & Add Details** - Click on any cell to:
   - Mark it as complete
   - Upload photos of your achievement
   - Record the completion date
   - Write notes and stories about the experience
   - Or just quickly mark it complete without details
4. **View Others' Achievements** - In the Statistics tab:
   - Click any user's card to view it in fullscreen
   - Click their completed items to see photos, dates, and stories
   - Photos can be clicked to view full-size
5. **View Statistics** - Check the "Statistics" tab to see:
   - Rankings by items completed
   - Rankings by bingos achieved
   - Visual overview of all users' progress
   - 📷 icon indicates items with photos
6. **Switch Users** - Use the "Switch User" tab to view or manage different family members

## Project Structure

```
bucket_list_bingo/
├── app.py                        # Flask application with API endpoints
├── models.py                     # Database models (Users, BingoData, Progress)
├── config.py                     # Configuration settings
├── requirements.txt              # Python dependencies
├── README.md                     # This file
├── migrate_add_cell_details.py   # Database migration script for new features
├── migrate_localStorage.html     # Migration tool for old data
├── instance/
│   └── bingo.db                 # SQLite database (created automatically)
├── frontend/                     # React app, built with Vite
│   ├── public/                  # Icons
│   └── src/                     # Components, views and styles
└── bucket_list_bingo.html       # Old version (for reference/migration)
```

## API Endpoints

The Flask backend provides these REST API endpoints:

**User Management:**
- `GET /api/users` - Get all users
- `POST /api/users` - Create new user with bingo data
- `GET /api/users/<user_id>` - Get specific user
- `DELETE /api/users/<user_id>` - Delete user and all data

**Bingo Card Data:**
- `GET /api/users/<user_id>/data` - Get user's bingo items
- `PUT /api/users/<user_id>/data` - Update user's bingo items

**Progress Tracking:**
- `GET /api/users/<user_id>/progress` - Get user's progress
- `PUT /api/users/<user_id>/progress` - Update user's progress
- `POST /api/users/<user_id>/randomize` - Mark card as randomized
- `POST /api/users/<user_id>/reset-progress` - Reset user's progress

**Completion Details (Photos & Stories):**
- `GET /api/users/<user_id>/cell/<cell_index>/details` - Get details for a specific cell
- `PUT /api/users/<user_id>/cell/<cell_index>/details` - Update details for a specific cell
- `DELETE /api/users/<user_id>/cell/<cell_index>/details` - Delete details for a specific cell

## Database

The application uses SQLite (stored in `instance/bingo.db`) with three tables:

- **users** - User information (id, name, created_at)
- **bingo_data** - Bingo card items for each user (items as JSON, year)
- **progress** - Progress tracking including:
  - Marked cells (which items are completed)
  - Randomization status
  - Cell details (photos, completion dates, notes) stored as JSON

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

Delete `instance/bingo.db` and restart the server - it will create a fresh database.

### Database getting too large?

Photos are stored as base64-encoded images in the database. If your database grows too large:
1. Photos are automatically compressed when uploaded (max 1200px width, 80% quality)
2. For very large databases, consider backing up and starting fresh each year
3. The database file is located at `instance/bingo.db` for easy backup

## Development

### Frontend

With Flask running on port 5000, start the dev server in a second terminal:
```bash
cd frontend
npm run dev
```

Open http://localhost:5173. Changes show up as you save, and API calls go to Flask. Run `npm test` for the unit tests.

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

Built with Flask, SQLAlchemy, and lots of family fun! 🎉
