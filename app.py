from flask import Flask, abort, jsonify, request, send_from_directory
from flask_cors import CORS
from werkzeug.exceptions import HTTPException
from models import COLORS, db, next_color, User, BingoData, Photo, Progress
from config import Config
from migrations import prepare_database
from photos import delete_photos, photo_routes, save_photos
import json
import os
import random
import uuid
from datetime import datetime, timezone

# The built React app (run "npm run build" in frontend/ to create it)
app = Flask(__name__, static_folder='frontend/dist', static_url_path='/static')
app.config.from_object(Config)
CORS(app)

# Initialize database
db.init_app(app)
app.register_blueprint(photo_routes)

with app.app_context():
    prepare_database()

@app.errorhandler(HTTPException)
def handle_error(error):
    """Report API errors as JSON"""
    if request.path.startswith('/api/'):
        return jsonify({'error': error.description}), error.code
    return error

# Serve the frontend. It has its own routes, so any path that isn't a file or
# part of the API gets the page.
@app.route('/')
@app.route('/<path:path>')
def index(path=''):
    return send_from_directory(app.static_folder, 'index.html')

# API Routes

@app.route('/api/<path:path>', methods=['GET', 'POST', 'PUT', 'PATCH', 'DELETE'])
def unknown_api_path(path):
    abort(404)

@app.route('/api/health', methods=['GET'])
def health():
    """Report whether the app can read its database"""
    db.session.query(User.id).first()
    return jsonify({'status': 'ok'})

@app.route('/api/users', methods=['GET'])
def get_all_users():
    """Get all users"""
    users = User.query.all()
    return jsonify([user.to_dict() for user in users])

def check_color(color):
    if color not in COLORS:
        abort(400, f"color must be one of {', '.join(COLORS)}")

@app.route('/api/users', methods=['POST'])
def create_user():
    """Create a user with their first card"""
    data = request.json
    color = data.get('color') or next_color(used for (used,) in db.session.query(User.color))
    check_color(color)
    user = User(id=f'user_{uuid.uuid4().hex}', name=data['userName'], color=color)
    db.session.add(user)
    progress = add_card(user, data['year'], data['items'])
    db.session.commit()
    return jsonify({'user': user.to_dict(), 'card': progress.to_dict()}), 201

@app.route('/api/users/<user_id>', methods=['GET'])
def get_user(user_id):
    """Get a specific user"""
    user = db.get_or_404(User, user_id)
    return jsonify(user.to_dict())

@app.route('/api/users/<user_id>', methods=['PATCH'])
def update_user(user_id):
    """Change a user's color. Two users may have the same one."""
    user = db.get_or_404(User, user_id)
    color = request.json.get('color')
    check_color(color)
    user.color = color
    db.session.commit()
    return jsonify(user.to_dict())

@app.route('/api/users/<user_id>', methods=['DELETE'])
def delete_user(user_id):
    """Delete a user and their cards from every year"""
    user = db.get_or_404(User, user_id)
    Photo.query.filter_by(user_id=user_id).delete()
    db.session.delete(user)
    db.session.commit()
    return '', 204

CARD_URL = '/api/users/<user_id>/cards/<int:year>'

def get_progress_or_404(user_id, year):
    return Progress.query.filter_by(user_id=user_id, year=year).first_or_404()

def lock_progress_or_404(user_id, year):
    """Get a card's progress to change it, holding off other writers until the commit.

    Two requests that both read the JSON, change it and write it back would
    lose one of the changes. An UPDATE makes SQLite lock the database, so what
    is read after it can't be out of date. It must be the first query of the request.
    """
    db.session.execute(db.update(Progress).filter_by(user_id=user_id, year=year).values(year=year))
    return get_progress_or_404(user_id, year)

def clear_progress(progress):
    progress.marked_cells = json.dumps([])

def add_card(user, year, items):
    """Give a user a new card. The caller commits."""
    card = BingoData(user=user, year=year, items=json.dumps(items), user_name=user.name)
    progress = Progress(user=user, year=year)
    db.session.add_all([card, progress])
    db.session.flush()  # fills in the defaults, such as updated_at
    return progress

@app.route(CARD_URL, methods=['GET'])
def get_card(user_id, year):
    """Get a user's card for one year"""
    return jsonify(get_progress_or_404(user_id, year).to_dict())

@app.route(CARD_URL, methods=['PUT'])
def save_card(user_id, year):
    """Set the items on a card, creating the card if that year has none"""
    items = request.json['items']
    user = db.get_or_404(User, user_id)
    progress = Progress.query.filter_by(user_id=user_id, year=year).first()
    if progress:
        progress.card.items = json.dumps(items)
        progress.updated_at = datetime.now(timezone.utc)
    else:
        progress = add_card(user, year, items)
    db.session.commit()
    return jsonify(progress.to_dict())

@app.route(CARD_URL, methods=['DELETE'])
def delete_card(user_id, year):
    """Delete a user's card for one year. The user stays, even without cards."""
    progress = get_progress_or_404(user_id, year)
    Photo.query.filter_by(user_id=user_id, year=year).delete()
    db.session.delete(progress.card)
    db.session.delete(progress)
    db.session.commit()
    return '', 204

@app.route(CARD_URL + '/shuffle', methods=['POST'])
def shuffle_card(user_id, year):
    """Shuffle the items and unlock the card for marking. A card can be shuffled once.

    A client that has animated its own shuffle can send the resulting `items`.
    `again` allows another shuffle, which clears the progress.
    """
    data = request.get_json(silent=True) or {}
    progress = lock_progress_or_404(user_id, year)
    if progress.randomized and not data.get('again'):
        abort(409, 'This card has already been shuffled')

    items = json.loads(progress.card.items)
    shuffled = data.get('items') or random.sample(items, len(items))
    if sorted(shuffled) != sorted(items):
        abort(400, 'items must be the items of this card in another order')

    progress.card.items = json.dumps(shuffled)
    progress.randomized = True
    clear_progress(progress)
    db.session.commit()
    return jsonify(progress.to_dict())

@app.route(CARD_URL + '/reset', methods=['POST'])
def reset_progress(user_id, year):
    """Unmark every square"""
    progress = lock_progress_or_404(user_id, year)
    clear_progress(progress)
    db.session.commit()
    return jsonify(progress.to_dict())

@app.route(CARD_URL + '/squares/<int:index>', methods=['PUT'])
def save_square(user_id, year, index):
    """Complete a square, or edit one that is complete: its date, notes and photos.

    `index` is the item's place in `items` (0-23), not its place on the grid.
    """
    data = request.json
    progress = lock_progress_or_404(user_id, year)
    if not progress.randomized:
        abort(409, 'Shuffle this card before completing squares')

    details = json.loads(progress.cell_details or '{}')
    current = details.get(str(index), {}).get('photos', [])
    details[str(index)] = {
        'photos': save_photos(user_id, year, data.get('photos', []), current),
        'date': data.get('date'),
        'notes': data.get('notes', '')
    }
    progress.cell_details = json.dumps(details)
    progress.marked_cells = json.dumps(sorted({*json.loads(progress.marked_cells or '[]'), index}))
    db.session.commit()
    return jsonify(progress.to_dict())

@app.route(CARD_URL + '/squares/<int:index>', methods=['DELETE'])
def unmark_square(user_id, year, index):
    """Unmark a square and delete its date, notes and photos"""
    progress = lock_progress_or_404(user_id, year)
    details = json.loads(progress.cell_details or '{}')
    delete_photos(details.pop(str(index), {}).get('photos', []))
    progress.cell_details = json.dumps(details)
    progress.marked_cells = json.dumps([i for i in json.loads(progress.marked_cells or '[]') if i != index])
    db.session.commit()
    return jsonify(progress.to_dict())

@app.route('/api/activity/feed', methods=['GET'])
def get_activity_feed():
    """Every completion of every user, newest first. ?year= limits it to one year's cards."""
    query = Progress.query.join(Progress.card).join(Progress.user)
    if year := request.args.get('year', type=int):
        query = query.filter(Progress.year == year)

    activities = []
    for progress in query:
        items = json.loads(progress.card.items)
        for index, details in json.loads(progress.cell_details or '{}').items():
            if not details.get('date'):
                continue
            photos = details.get('photos', [])
            activities.append({
                'userId': progress.user_id,
                'userName': progress.user.name,
                'color': progress.user.color,
                'year': progress.year,
                'itemText': items[int(index)],
                'cellIndex': int(index),
                'date': details['date'],
                'photos': photos,
                'photoThumbnail': f'{photos[0]}/thumb' if photos else None,
                'notes': details.get('notes', '')
            })

    # User ID as the tiebreaker
    activities.sort(key=lambda a: (a['date'], a['userId']), reverse=True)
    return jsonify(activities)

if __name__ == '__main__':
    debug = os.environ.get('FLASK_DEBUG') == '1'
    app.run(debug=debug, host='0.0.0.0', port=5000)
