from conftest import ITEMS

ITEMS_2027 = [f'New item {i}' for i in range(24)]


def test_a_player_can_have_a_card_per_year(client, sam):
    client.put(f'{sam}/cards/2026/progress', json={'markedCells': [3], 'randomized': True})

    assert client.put(f'{sam}/cards/2027', json={'items': ITEMS_2027}).status_code == 200

    old = client.get(f'{sam}/cards/2026').json
    new = client.get(f'{sam}/cards/2027').json
    assert (old['items'], old['markedCells'], old['randomized']) == (ITEMS, [3], True)
    assert (new['items'], new['markedCells'], new['randomized']) == (ITEMS_2027, [], False)
    assert client.get(sam).json['years'] == [2026, 2027]


def test_saving_a_card_again_keeps_its_progress(client, sam):
    client.put(f'{sam}/cards/2026/progress', json={'markedCells': [3], 'randomized': True})
    card = client.put(f'{sam}/cards/2026', json={'items': ITEMS_2027}).json
    assert card['items'] == ITEMS_2027
    assert card['markedCells'] == [3]


def test_deleting_a_card_leaves_the_other_years(client, sam):
    client.put(f'{sam}/cards/2027', json={'items': ITEMS_2027})
    assert client.delete(f'{sam}/cards/2027').status_code == 204
    assert client.get(f'{sam}/cards/2027').status_code == 404
    assert client.get(sam).json['years'] == [2026]


def test_deleting_a_player_deletes_every_card(client, sam):
    client.put(f'{sam}/cards/2027', json={'items': ITEMS_2027})
    assert client.delete(sam).status_code == 204
    assert client.get('/api/users').json == []
    assert client.get(f'{sam}/cards/2026').status_code == 404


def test_the_feed_can_be_limited_to_a_year(client, sam):
    client.put(f'{sam}/cards/2027', json={'items': ITEMS_2027})
    for year in (2026, 2027):
        client.put(f'{sam}/cards/{year}/progress', json={'markedCells': [0], 'randomized': True})
        client.put(f'{sam}/cards/{year}/squares/0', json={'date': f'{year}-05-01'})

    everything = client.get('/api/activity/feed').json
    assert [(a['year'], a['itemText']) for a in everything] == [(2027, 'New item 0'), (2026, 'Item 0')]
    assert [a['year'] for a in client.get('/api/activity/feed?year=2026').json] == [2026]
