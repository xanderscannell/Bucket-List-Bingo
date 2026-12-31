from conftest import ITEMS
from models import COLORS


def create(client, **extra):
    return client.post('/api/users', json={'userName': 'P', 'year': 2026, 'items': ITEMS, **extra})


def test_new_players_get_the_least_used_color(client):
    colors = [create(client).json['user']['color'] for _ in range(7)]
    assert colors[:6] == COLORS
    assert colors[6] == COLORS[0]


def test_a_player_can_choose_a_color(client):
    created = create(client, color='violet').json
    assert created['user']['color'] == created['card']['color'] == 'violet'
    url = f"/api/users/{created['user']['id']}"
    assert client.patch(url, json={'color': 'grass'}).json['color'] == 'grass'
    assert client.get(url).json['color'] == 'grass'


def test_other_colors_are_refused(client, sam):
    assert create(client, color='beige').status_code == 400
    assert client.patch(sam, json={'color': 'beige'}).status_code == 400
