from flask_sqlalchemy import SQLAlchemy
from datetime import datetime, timezone
import json

db = SQLAlchemy()

# The pencils a player can have, in the order they are given out
COLORS = ['tomato', 'cobalt', 'grass', 'marigold', 'bubblegum', 'violet']

def next_color(used):
    """The color that the fewest players have"""
    return min(COLORS, key=list(used).count)

class User(db.Model):
    __tablename__ = 'users'

    id = db.Column(db.String(50), primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    # One of COLORS. Always set, except on rows added by a release from before
    # players had a color; migrations.py fills those in.
    color = db.Column(db.String(20), nullable=True)
    # Admins can change every card and make links. NULL is no.
    is_admin = db.Column(db.Boolean, nullable=True)
    created_at = db.Column(db.DateTime, nullable=False, default=lambda: datetime.now(timezone.utc))

    # Relationships
    bingo_data = db.relationship('BingoData', backref='user', lazy=True, cascade='all, delete-orphan')
    progress = db.relationship('Progress', backref='user', lazy=True, cascade='all, delete-orphan')
    links = db.relationship('Link', backref='user', lazy=True, cascade='all, delete-orphan')
    devices = db.relationship('Device', backref='user', lazy=True, cascade='all, delete-orphan')

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'color': self.color,
            'joined': bool(self.devices),
            'years': sorted(card.year for card in self.bingo_data),
            'createdAt': self.created_at.isoformat()
        }

class BingoData(db.Model):
    __tablename__ = 'bingo_data'
    __table_args__ = (db.UniqueConstraint('user_id', 'year'),)

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.String(50), db.ForeignKey('users.id'), nullable=False)
    items = db.Column(db.Text, nullable=False)  # JSON array of 24 strings
    year = db.Column(db.Integer, nullable=False)
    user_name = db.Column(db.String(100), nullable=False)  # Denormalized for convenience

class Progress(db.Model):
    __tablename__ = 'progress'
    __table_args__ = (db.UniqueConstraint('user_id', 'year'),)

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.String(50), db.ForeignKey('users.id'), nullable=False)
    # The card's year. Always set, except on rows added by a release from before
    # there was a card per year; migrations.py fills those in.
    year = db.Column(db.Integer, nullable=True)
    marked_cells = db.Column(db.Text, nullable=True)  # JSON array of indices
    cell_details = db.Column(db.Text, nullable=True)  # JSON object of item index to {date, notes, photos}, where photos are URLs
    randomized = db.Column(db.Boolean, nullable=False, default=False)
    updated_at = db.Column(db.DateTime, nullable=False, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    # The card this is the progress of: same user, same year
    card = db.relationship(
        'BingoData',
        primaryjoin='and_(foreign(Progress.user_id) == BingoData.user_id, foreign(Progress.year) == BingoData.year)',
        viewonly=True
    )

    def completed_squares(self):
        """The details of the marked squares, by item index. Some have no details.

        Before resetting a card also cleared the details, it left them on
        squares that are no longer marked. Those are not shown.
        """
        marked = json.loads(self.marked_cells or '[]')
        details = json.loads(self.cell_details or '{}')
        return {index: square for index, square in details.items() if int(index) in marked}

    def to_dict(self):
        """The whole card: its items as well as its progress"""
        items = json.loads(self.card.items)
        return {
            'userId': self.user_id,
            'userName': self.user.name,
            'color': self.user.color,
            'year': self.year,
            'items': items,
            'draft': not all(items),
            'randomized': self.randomized,
            'markedCells': json.loads(self.marked_cells or '[]'),
            'cellDetails': self.completed_squares(),
            'updatedAt': self.updated_at.isoformat()
        }

class Photo(db.Model):
    __tablename__ = 'photos'

    id = db.Column(db.String(32), primary_key=True)
    user_id = db.Column(db.String(50), db.ForeignKey('users.id'), nullable=False)
    year = db.Column(db.Integer, nullable=False)  # Of the card it is on
    mime_type = db.Column(db.String(50), nullable=False)
    # Before data, so that SQLite needn't read past the full photo to reach it
    thumbnail = db.Column(db.LargeBinary, nullable=True)
    data = db.Column(db.LargeBinary, nullable=False)

class Link(db.Model):
    """A personal link that signs in a device. See auth.py."""
    __tablename__ = 'links'

    token_hash = db.Column(db.String(64), primary_key=True)
    user_id = db.Column(db.String(50), db.ForeignKey('users.id'), nullable=False)
    expires_at = db.Column(db.DateTime, nullable=True)  # NULL is never

class Device(db.Model):
    """A device that is signed in"""
    __tablename__ = 'devices'

    token_hash = db.Column(db.String(64), primary_key=True)
    user_id = db.Column(db.String(50), db.ForeignKey('users.id'), nullable=False)
    created_at = db.Column(db.DateTime, nullable=False, default=lambda: datetime.now(timezone.utc))
