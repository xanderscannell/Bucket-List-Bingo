"""Bring an existing database up to date with models.py.

This runs every time the app starts, before it serves anything. Each step looks
at the data and does nothing if there is nothing to do. The steps share one
transaction, so a failure leaves the database as it was.

A failed deploy goes back to the previous image but not to the previous
database. So the older code must still run on a migrated database: keep its
tables and columns, and let new columns be NULL, as older code won't fill them.
Rows it adds in the meantime are repaired the next time this runs.
"""
import json
import sqlite3
from contextlib import closing

from sqlalchemy.dialects import sqlite
from sqlalchemy.schema import CreateTable

from models import BingoData, Progress, db, next_color
from photos import MIME_TYPES, new_photo_id, parse_data_url, photo_url


def prepare_database():
    """Create missing tables, then migrate. Needs an app context."""
    db.create_all()
    # Autocommit mode, so that BEGIN and COMMIT here are the only ones
    with closing(sqlite3.connect(db.engine.url.database, timeout=30, isolation_level=None)) as conn:
        conn.execute('BEGIN IMMEDIATE')
        try:
            _allow_a_card_per_year(conn)
            _give_every_card_its_progress(conn)
            _move_photos_out_of_the_cards(conn)
            _give_every_player_a_color(conn)
            conn.execute('COMMIT')
        except BaseException:
            conn.execute('ROLLBACK')
            raise


def _columns(conn, table):
    return [row[1] for row in conn.execute(f'PRAGMA table_info({table})')]


def _allow_a_card_per_year(conn):
    # SQLite can't drop the old UNIQUE (user_id), so the tables are rebuilt
    if 'year' in _columns(conn, 'progress'):
        return
    for model in (BingoData, Progress):
        table = model.__tablename__
        shared = ', '.join(c for c in _columns(conn, table) if c in model.__table__.columns)
        count = f'SELECT COUNT(*) FROM {table}'
        before = conn.execute(count).fetchone()

        conn.execute(f'ALTER TABLE {table} RENAME TO old_{table}')
        conn.execute(str(CreateTable(model.__table__).compile(dialect=sqlite.dialect())))
        conn.execute(f'INSERT INTO {table} ({shared}) SELECT {shared} FROM old_{table}')
        if conn.execute(count).fetchone() != before:
            raise RuntimeError(f'Rows went missing while rebuilding {table}')
        conn.execute(f'DROP TABLE old_{table}')


def _give_every_card_its_progress(conn):
    conn.execute('''
        UPDATE progress SET year = (
            SELECT MAX(year) FROM bingo_data AS card
            WHERE card.user_id = progress.user_id AND NOT EXISTS (
                SELECT 1 FROM progress AS other
                WHERE other.user_id = card.user_id AND other.year = card.year
            )
        ) WHERE year IS NULL
    ''')
    conn.execute('''
        INSERT INTO progress (user_id, year, randomized, updated_at)
        SELECT user_id, year, 0, strftime('%Y-%m-%d %H:%M:%f', 'now') FROM bingo_data AS card
        WHERE NOT EXISTS (
            SELECT 1 FROM progress WHERE progress.user_id = card.user_id AND progress.year = card.year
        )
    ''')


def _move_photos_out_of_the_cards(conn):
    # Thumbnails are left for later (see photos.py), to keep the start quick
    ids = conn.execute(
        "SELECT id FROM progress WHERE year IS NOT NULL AND cell_details LIKE '%\"data:%'").fetchall()
    for (progress_id,) in ids:
        user_id, year, cell_details = conn.execute(
            'SELECT user_id, year, cell_details FROM progress WHERE id = ?', (progress_id,)).fetchone()
        details = json.loads(cell_details)
        for square in details.values():
            square['photos'] = [_move_photo(conn, user_id, year, photo) for photo in square.get('photos') or []]
        conn.execute('UPDATE progress SET cell_details = ? WHERE id = ?', (json.dumps(details), progress_id))


def _move_photo(conn, user_id, year, photo):
    if not photo.startswith('data:'):
        return photo  # moved already
    try:
        mime_type, data = parse_data_url(photo)
    except ValueError:
        return photo  # broken, but not ours to throw away
    if mime_type not in MIME_TYPES.values():
        mime_type = 'application/octet-stream'
    photo_id = new_photo_id()
    conn.execute('INSERT INTO photos (id, user_id, year, mime_type, data) VALUES (?, ?, ?, ?, ?)',
                 (photo_id, user_id, year, mime_type, data))
    return photo_url(photo_id)


def _give_every_player_a_color(conn):
    if 'color' not in _columns(conn, 'users'):
        conn.execute('ALTER TABLE users ADD COLUMN color VARCHAR(20)')
    used = [color for (color,) in conn.execute('SELECT color FROM users WHERE color IS NOT NULL')]
    for (user_id,) in conn.execute('SELECT id FROM users WHERE color IS NULL ORDER BY created_at, id').fetchall():
        used.append(next_color(used))
        conn.execute('UPDATE users SET color = ? WHERE id = ?', (used[-1], user_id))
