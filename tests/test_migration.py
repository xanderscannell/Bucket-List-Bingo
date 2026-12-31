"""Migrating databases made by the release before there was a card per year."""
import base64
import json
import sqlite3
from contextlib import closing
from io import BytesIO

import pytest
from flask import Flask
from PIL import Image

import migrations
from conftest import ITEMS, data_url
from models import Photo, Progress, User, db
from photos import photo_routes

OLD_SCHEMA = '''
    CREATE TABLE users (
        id VARCHAR(50) NOT NULL, name VARCHAR(100) NOT NULL, created_at DATETIME NOT NULL, PRIMARY KEY (id)
    );
    CREATE TABLE bingo_data (
        id INTEGER NOT NULL, user_id VARCHAR(50) NOT NULL, items TEXT NOT NULL, year INTEGER NOT NULL,
        user_name VARCHAR(100) NOT NULL,
        PRIMARY KEY (id), UNIQUE (user_id), FOREIGN KEY(user_id) REFERENCES users (id)
    );
    CREATE TABLE progress (
        id INTEGER NOT NULL, user_id VARCHAR(50) NOT NULL, marked_cells TEXT, randomized BOOLEAN NOT NULL,
        updated_at DATETIME NOT NULL, cell_details TEXT,
        PRIMARY KEY (id), UNIQUE (user_id), FOREIGN KEY(user_id) REFERENCES users (id)
    );
'''
TIME = '2026-01-02 03:04:05.678901'
BROKEN_PHOTO = 'data:image/jpeg;base64,not base64!'
UNREADABLE_PHOTO = 'data:image/heic;base64,aGVsbG8='
DETAILS = {
    '3': {'photos': [data_url(color='red'), data_url(color='blue', format='PNG')], 'date': '2026-03-22', 'notes': 'Café ☕'},
    '7': {'photos': [], 'date': '2026-03-23', 'notes': ''},
    '9': {'photos': [BROKEN_PHOTO, UNREADABLE_PHOTO], 'date': None, 'notes': 'data:'}
}


@pytest.fixture
def path(tmp_path):
    path = tmp_path / 'old.db'
    with closing(sqlite3.connect(path)) as conn, conn:
        conn.executescript(OLD_SCHEMA)
        for user_id, name in (('user_1', 'Ann'), ('user_2', 'Bob')):
            conn.execute('INSERT INTO users VALUES (?, ?, ?)', (user_id, name, TIME))
            conn.execute('INSERT INTO bingo_data (user_id, items, year, user_name) VALUES (?, ?, 2026, ?)',
                         (user_id, json.dumps(ITEMS), name))
        # Bob has no progress row, which the old code allowed
        conn.execute('INSERT INTO progress (user_id, marked_cells, randomized, updated_at, cell_details) '
                     'VALUES (?, ?, 1, ?, ?)', ('user_1', '[3, 7, 9]', TIME, json.dumps(DETAILS)))
    return path


@pytest.fixture
def migrated(path):
    """An app on the old database, after its first start"""
    app = Flask(__name__)
    app.config['SQLALCHEMY_DATABASE_URI'] = f'sqlite:///{path.as_posix()}'
    db.init_app(app)
    with app.app_context():
        migrations.prepare_database()
        yield app
        db.engine.dispose()


def dump(path):
    with closing(sqlite3.connect(path)) as conn:
        return list(conn.iterdump())


def card(user_id, year=2026):
    return Progress.query.filter_by(user_id=user_id, year=year).one().to_dict()


def test_cards_and_progress_survive(migrated):
    ann = card('user_1')
    assert ann['items'] == ITEMS
    assert ann['markedCells'] == [3, 7, 9]
    without_photos = {index: {**square, 'photos': None} for index, square in DETAILS.items()}
    assert {index: {**square, 'photos': None} for index, square in ann['cellDetails'].items()} == without_photos
    assert ann['randomized'] is True
    assert ann['updatedAt'] == '2026-01-02T03:04:05.678901'
    assert card('user_2')['markedCells'] == []


def test_players_get_different_colors(migrated):
    assert [user.color for user in User.query.order_by(User.id)] == ['tomato', 'cobalt']


def test_a_second_year_fits(migrated):
    db.session.execute(db.text(
        "INSERT INTO bingo_data (user_id, items, year, user_name) VALUES ('user_1', '[]', 2027, 'Ann')"))
    db.session.commit()
    assert db.session.get(User, 'user_1').to_dict()['years'] == [2026, 2027]


def test_migrating_again_changes_nothing(migrated, path):
    before = dump(path)
    migrations.prepare_database()
    assert dump(path) == before


def test_a_failure_leaves_the_database_alone(path, monkeypatch):
    def fail(conn):
        raise RuntimeError('boom')
    monkeypatch.setattr(migrations, '_give_every_player_a_color', fail)
    before = dump(path)

    app = Flask(__name__)
    app.config['SQLALCHEMY_DATABASE_URI'] = f'sqlite:///{path.as_posix()}'
    db.init_app(app)
    with app.app_context():
        with pytest.raises(RuntimeError, match='boom'):
            migrations.prepare_database()
        db.engine.dispose()
    # create_all() may have added tables, but nothing old has changed
    assert set(before) <= set(dump(path))


def test_rows_added_after_a_rollback_are_repaired(migrated):
    """After a failed deploy the old code runs on the migrated database, and leaves the new columns empty"""
    db.session.execute(db.text(f"INSERT INTO users (id, name, created_at) VALUES ('user_3', 'Cat', '{TIME}')"))
    db.session.execute(db.text(
        "INSERT INTO bingo_data (user_id, items, year, user_name) VALUES ('user_3', '[]', 2026, 'Cat')"))
    db.session.execute(db.text(
        f"INSERT INTO progress (user_id, marked_cells, randomized, updated_at) VALUES ('user_3', '[5]', 1, '{TIME}')"))
    db.session.commit()

    migrations.prepare_database()
    assert card('user_3')['markedCells'] == [5]
    assert card('user_3')['color'] == 'grass'


def decode(url):
    return base64.b64decode(url.split(',')[1])


def test_photos_move_to_their_own_table(migrated):
    details = card('user_1')['cellDetails']
    photos = [db.session.get(Photo, url.rsplit('/', 1)[1]) for url in details['3']['photos']]
    assert [photo.data for photo in photos] == [decode(url) for url in DETAILS['3']['photos']]
    assert [photo.mime_type for photo in photos] == ['image/jpeg', 'image/png']
    assert {(photo.user_id, photo.year) for photo in photos} == {('user_1', 2026)}


def test_photos_that_cannot_be_read_are_kept(migrated):
    broken, unreadable = card('user_1')['cellDetails']['9']['photos']
    assert broken == BROKEN_PHOTO
    photo = db.session.get(Photo, unreadable.rsplit('/', 1)[1])
    assert (photo.data, photo.mime_type) == (b'hello', 'application/octet-stream')


def test_migrated_photos_are_served_with_a_thumbnail(migrated):
    migrated.register_blueprint(photo_routes)
    details = card('user_1')['cellDetails']
    client = migrated.test_client()
    url = details['3']['photos'][0]
    for _ in range(2):  # made the first time, stored the second
        with Image.open(BytesIO(client.get(f'{url}/thumb').data)) as image:
            assert image.size == (480, 360)
    unreadable = details['9']['photos'][1]
    assert client.get(f'{unreadable}/thumb').data == b'hello'


def test_photos_added_after_a_rollback_are_moved(migrated):
    """The old code puts data URLs in the cards again, next to the URLs it kept"""
    progress = Progress.query.filter_by(user_id='user_1').one()
    details = json.loads(progress.cell_details)
    kept = details['3']['photos'][0]
    details['3']['photos'] = [kept, data_url(color='green')]
    progress.cell_details = json.dumps(details)
    db.session.commit()

    migrations.prepare_database()
    db.session.expire_all()
    photos = card('user_1')['cellDetails']['3']['photos']
    assert photos[0] == kept
    assert db.session.get(Photo, photos[1].rsplit('/', 1)[1]).data == decode(data_url(color='green'))
