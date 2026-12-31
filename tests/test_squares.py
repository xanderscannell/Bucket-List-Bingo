from concurrent.futures import ThreadPoolExecutor

import pytest

from app import app
from conftest import ITEMS


@pytest.fixture
def card(sam):
    return f'{sam}/cards/2026'


def test_completing_a_square_marks_it_and_saves_its_details(client, card):
    saved = client.put(f'{card}/squares/5', json={'date': '2026-05-01', 'notes': 'Rain!'}).json
    assert saved['markedCells'] == [5]
    assert saved['cellDetails'] == {'5': {'date': '2026-05-01', 'notes': 'Rain!', 'photos': []}}
    assert client.get(card).json == saved


def test_editing_a_square_replaces_its_details(client, card):
    client.put(f'{card}/squares/5', json={'date': '2026-05-01', 'notes': 'Rain!'})
    saved = client.put(f'{card}/squares/5', json={'date': '2026-05-02', 'notes': 'Sun'}).json
    assert saved['markedCells'] == [5]
    assert saved['cellDetails']['5'] == {'date': '2026-05-02', 'notes': 'Sun', 'photos': []}


def test_unmarking_a_square_leaves_the_others(client, card):
    for index in (5, 3):
        client.put(f'{card}/squares/{index}', json={'date': '2026-05-01'})
    saved = client.delete(f'{card}/squares/5').json
    assert saved['markedCells'] == [3]
    assert list(saved['cellDetails']) == ['3']


def test_devices_saving_at_the_same_time_lose_nothing(card):
    def save(index):
        return app.test_client().put(f'{card}/squares/{index}', json={'notes': str(index)}).status_code

    with ThreadPoolExecutor(8) as pool:
        assert set(pool.map(save, range(24))) == {200}

    saved = app.test_client().get(card).json
    assert saved['markedCells'] == list(range(24))
    assert {index: square['notes'] for index, square in saved['cellDetails'].items()} \
        == {str(i): str(i) for i in range(24)}


def test_a_card_must_be_shuffled_first(client, sam):
    client.put(f'{sam}/cards/2027', json={'items': ITEMS})
    assert client.put(f'{sam}/cards/2027/squares/0', json={}).status_code == 409


def test_a_card_is_shuffled_once(client, sam):
    card = f'{sam}/cards/2027'
    client.put(card, json={'items': ITEMS})
    shuffled = client.post(f'{card}/shuffle').json
    assert shuffled['randomized'] is True
    assert shuffled['items'] != ITEMS and sorted(shuffled['items']) == sorted(ITEMS)

    assert client.post(f'{card}/shuffle').status_code == 409
    assert client.get(card).json['items'] == shuffled['items']


def test_shuffling_again_clears_the_progress(client, card):
    client.put(f'{card}/squares/5', json={})
    assert client.post(f'{card}/shuffle', json={'again': True}).json['markedCells'] == []


def test_a_client_can_choose_the_order_but_not_the_items(client, sam):
    card = f'{sam}/cards/2027'
    client.put(card, json={'items': ITEMS})
    assert client.post(f'{card}/shuffle', json={'items': ['Other'] * 24}).status_code == 400
    assert client.post(f'{card}/shuffle', json={'items': ITEMS[::-1]}).json['items'] == ITEMS[::-1]
