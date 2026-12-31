from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS
from models import db, User, BingoData, Photo, Progress
from config import Config
from migrations import prepare_database
from photos import delete_photos, photo_routes, save_photos
import json
import os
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

# Serve the frontend
@app.route('/')
def index():
    return send_from_directory(app.static_folder, 'index.html')

# API Routes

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

@app.route('/api/users', methods=['POST'])
def create_user():
    """Create a user with their first card"""
    data = request.json
    user = User(id=f'user_{uuid.uuid4().hex}', name=data['userName'])
    db.session.add(user)
    progress = add_card(user, data['year'], data['items'])
    db.session.commit()
    return jsonify({'user': user.to_dict(), 'card': progress.to_dict()}), 201

@app.route('/api/users/<user_id>', methods=['GET'])
def get_user(user_id):
    """Get a specific user"""
    user = User.query.get_or_404(user_id)
    return jsonify(user.to_dict())

@app.route('/api/users/<user_id>', methods=['DELETE'])
def delete_user(user_id):
    """Delete a user and their cards from every year"""
    user = User.query.get_or_404(user_id)
    Photo.query.filter_by(user_id=user_id).delete()
    db.session.delete(user)
    db.session.commit()
    return '', 204

CARD_URL = '/api/users/<user_id>/cards/<int:year>'

def get_progress_or_404(user_id, year):
    return Progress.query.filter_by(user_id=user_id, year=year).first_or_404()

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
    user = User.query.get_or_404(user_id)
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

@app.route(CARD_URL + '/progress', methods=['PUT'])
def update_progress(user_id, year):
    """Set which squares are marked, and whether the card was shuffled"""
    data = request.json
    progress = get_progress_or_404(user_id, year)
    if 'markedCells' in data:
        progress.marked_cells = json.dumps(data['markedCells'])
    if 'randomized' in data:
        progress.randomized = data['randomized']
    db.session.commit()
    return jsonify(progress.to_dict())

@app.route(CARD_URL + '/reset', methods=['POST'])
def reset_progress(user_id, year):
    """Unmark every square"""
    progress = get_progress_or_404(user_id, year)
    progress.marked_cells = json.dumps([])
    db.session.commit()
    return jsonify(progress.to_dict())

@app.route(CARD_URL + '/squares/<int:index>', methods=['PUT'])
def update_square_details(user_id, year, index):
    """Set the date, photos and notes of one square"""
    data = request.json
    progress = get_progress_or_404(user_id, year)
    details = json.loads(progress.cell_details or '{}')
    current = details.get(str(index), {}).get('photos', [])
    details[str(index)] = {
        'photos': save_photos(user_id, year, data.get('photos', []), current),
        'date': data.get('date'),
        'notes': data.get('notes', '')
    }
    progress.cell_details = json.dumps(details)
    db.session.commit()
    return jsonify(progress.to_dict())

@app.route(CARD_URL + '/squares/<int:index>', methods=['DELETE'])
def delete_square_details(user_id, year, index):
    """Delete the date, photos and notes of one square"""
    progress = get_progress_or_404(user_id, year)
    details = json.loads(progress.cell_details or '{}')
    delete_photos(details.pop(str(index), {}).get('photos', []))
    progress.cell_details = json.dumps(details)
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
