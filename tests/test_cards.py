import json

import pytest

from app import app
from conftest import ITEMS, data_url
from models import Photo, Progress, db

DRAFT = ['Learn to juggle'] + [''] * 23


@pytest.fixture
def card(sam):
    return f'{sam}/cards/2026'


def test_everyones_cards_come_in_one_request(client, sam):
    client.post('/api/users', json={'userName': 'Kim', 'year': 2027, 'items': ITEMS})
    client.put(f'{sam}/cards/2027', json={'items': ITEMS})
    cards = client.get('/api/cards?year=2027').json
    assert [card['userName'] for card in cards] == ['Sam', 'Kim']
    assert cards[0] == client.get(f'{sam}/cards/2027').json
    assert [card['userName'] for card in client.get('/api/cards?year=2026').json] == ['Sam']
    assert client.get('/api/cards?year=2030').json == []
    assert client.get('/api/cards').status_code == 400


def test_resetting_clears_details_and_photos(client, card):
    client.put(f'{card}/squares/5', json={'date': '2026-05-01', 'notes': 'Rain!', 'photos': [data_url()]})
    saved = client.post(f'{card}/reset').json
    assert (saved['markedCells'], saved['cellDetails'], saved['randomized']) == ([], {}, True)
    assert client.get('/api/activity/feed').json == []
    with app.app_context():
        assert Photo.query.count() == 0


def test_details_left_by_an_old_reset_are_not_shown(client, card):
    with app.app_context():
        Progress.query.one().cell_details = json.dumps({'5': {'date': '2026-05-01', 'notes': '', 'photos': []}})
        db.session.commit()
    assert client.get(card).json['cellDetails'] == {}
    assert client.get('/api/activity/feed').json == []


def test_a_half_written_card_is_a_draft(client, sam):
    card = f'{sam}/cards/2027'
    saved = client.put(card, json={'items': DRAFT}).json
    assert (saved['draft'], saved['items']) == (True, DRAFT)
    assert client.post(f'{card}/shuffle').status_code == 409

    assert client.put(card, json={'items': ITEMS}).json['draft'] is False
    assert client.post(f'{card}/shuffle').status_code == 200
    assert client.put(card, json={'items': DRAFT}).status_code == 400


def test_a_player_can_start_without_a_card(client):
    created = client.post('/api/users', json={'userName': ' Kim '}).json
    assert created['card'] is None
    assert (created['user']['name'], created['user']['years']) == ('Kim', [])


def test_a_new_player_can_start_with_an_empty_draft(client):
    assert client.post('/api/users', json={'userName': 'Kim', 'year': 2027}).json['card']['items'] == [''] * 24


@pytest.mark.parametrize('body', [
    None, [], 'text', {}, {'userName': ''}, {'userName': '  '}, {'userName': 5}, {'userName': 'x' * 101},
    {'userName': 'Kim', 'year': '2027'}, {'userName': 'Kim', 'year': 1}, {'userName': 'Kim', 'year': None},
    {'userName': 'Kim', 'year': 2027, 'items': ['one']},
])
def test_a_bad_player_is_refused(client, body):
    response = client.post('/api/users', json=body)
    assert response.status_code == 400
    assert response.json['error']
    assert client.get('/api/users').json == []


@pytest.mark.parametrize('items', [
    None, 'text', [], ITEMS[:23], ITEMS + ['One more'], ITEMS[:23] + [None], ITEMS[:23] + ['x' * 201],
])
def test_bad_items_are_refused(client, card, items):
    assert client.put(card, json={'items': items}).status_code == 400
    assert client.get(card).json['items'] == ITEMS


@pytest.mark.parametrize('body', [
    [], {'date': 'yesterday'}, {'date': '2026-02-30'}, {'date': '20260501'}, {'date': 5}, {'notes': 5},
    {'notes': 'x' * 5001}, {'photos': 'text'}, {'photos': [None]}, {'photos': [{}]},
])
def test_a_bad_square_is_refused(client, card, body):
    assert client.put(f'{card}/squares/5', json=body).status_code == 400
    assert client.get(card).json['markedCells'] == []


def test_a_square_must_be_on_the_card(client, card):
    assert client.put(f'{card}/squares/24', json={}).status_code == 404
    assert client.delete(f'{card}/squares/24').status_code == 404


@pytest.mark.parametrize('items', ['text', 5, [None] * 24, [['a']] * 24])
def test_a_bad_shuffle_is_refused(client, card, items):
    assert client.post(f'{card}/shuffle', json={'items': items, 'again': True}).status_code == 400


def test_a_request_that_is_too_large_is_refused(client, card, monkeypatch):
    monkeypatch.setitem(app.config, 'MAX_CONTENT_LENGTH', 1000)
    response = client.put(f'{card}/squares/5', json={'notes': 'x' * 2000})
    assert response.status_code == 413
    assert response.json['error']
