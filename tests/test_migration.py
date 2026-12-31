"""Migrating databases made by the release before there was a card per year."""
import json
import sqlite3
from contextlib import closing

import pytest
from flask import Flask

import migrations
from conftest import ITEMS
from models import Progress, User, db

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
DETAILS = {'3': {'photos': [], 'date': '2026-03-22', 'notes': 'Café ☕'}}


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
                     'VALUES (?, ?, 1, ?, ?)', ('user_1', '[3, 7]', TIME, json.dumps(DETAILS)))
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
    assert ann['markedCells'] == [3, 7]
    assert ann['cellDetails'] == DETAILS
    assert ann['randomized'] is True
    assert ann['updatedAt'] == '2026-01-02T03:04:05.678901'
    assert card('user_2')['markedCells'] == []


def test_a_second_year_fits(migrated):
    db.session.execute(db.text(
        "INSERT INTO bingo_data (user_id, items, year, user_name) VALUES ('user_1', '[]', 2027, 'Ann')"))
    db.session.commit()
    assert User.query.get('user_1').to_dict()['years'] == [2026, 2027]


def test_migrating_again_changes_nothing(migrated, path):
    before = dump(path)
    migrations.prepare_database()
    assert dump(path) == before


def test_a_failure_leaves_the_database_alone(path, monkeypatch):
    def fail(conn):
        raise RuntimeError('boom')
    monkeypatch.setattr(migrations, '_give_every_card_its_progress', fail)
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
    """After a failed deploy the old code runs on the migrated database, and doesn't know progress.year"""
    db.session.execute(db.text(f"INSERT INTO users (id, name, created_at) VALUES ('user_3', 'Cat', '{TIME}')"))
    db.session.execute(db.text(
        "INSERT INTO bingo_data (user_id, items, year, user_name) VALUES ('user_3', '[]', 2026, 'Cat')"))
    db.session.execute(db.text(
        f"INSERT INTO progress (user_id, marked_cells, randomized, updated_at) VALUES ('user_3', '[5]', 1, '{TIME}')"))
    db.session.commit()

    migrations.prepare_database()
    assert card('user_3')['markedCells'] == [5]
