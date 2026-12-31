from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta

import pytest

import auth
from app import app
from conftest import ITEMS, data_url
from make_admin import make_admin
from models import Device, Link, User


def token_of(path):
    page, token = path.split('#')
    assert page == '/join'
    return token


def sign_in(path):
    device = app.test_client()
    assert device.post('/api/session', json={'token': token_of(path)}).status_code == 200
    return device


@pytest.fixture
def admin(visitor):
    """The admin's device"""
    with app.app_context():
        path = make_admin('Ada', is_new=True)
    return sign_in(path)


def add_player(admin, name):
    """Returns the player's URL and a signed-in device of theirs"""
    created = admin.post('/api/users', json={'userName': name, 'year': 2027, 'items': ITEMS}).json
    url = f"/api/users/{created['user']['id']}"
    return url, sign_in(admin.post(f'{url}/link').json['path'])


@pytest.fixture
def sam(admin):
    return add_player(admin, 'Sam')


@pytest.fixture
def kim(admin):
    return add_player(admin, 'Kim')


def test_a_visitor_sees_nothing(visitor, sam):
    url, _ = sam
    rules = [rule for rule in app.url_map.iter_rules()
             if rule.rule.startswith('/api/') and rule.endpoint not in auth.PUBLIC_ENDPOINTS]
    assert len(rules) > 15
    for rule in rules:
        path = rule.rule.replace('<user_id>', url.rsplit('/', 1)[1]).replace('<int:year>', '2027') \
            .replace('<int:index>', '1').replace('<photo_id>', 'x').replace('<path:path>', 'x')
        for method in rule.methods - {'OPTIONS'}:
            assert visitor.open(path, method=method, json={}).status_code == 401, (method, path)
    assert visitor.get('/api/session').json == {'user': None, 'isAdmin': False}
    assert visitor.get('/api/health').status_code == 200


def test_a_link_signs_in_its_player(visitor, admin, sam):
    url, _ = sam
    token = token_of(admin.post(f'{url}/link').json['path'])
    assert visitor.post('/api/session/preview', json={'token': token}).json == {'name': 'Sam'}
    assert visitor.get('/api/session').json['user'] is None

    response = visitor.post('/api/session', json={'token': token})
    assert response.json['user']['name'] == 'Sam'
    assert response.json['isAdmin'] is False
    assert visitor.get('/api/session').json == response.json
    assert visitor.get('/api/cards?year=2027').status_code == 200


def test_the_cookie_is_protected(visitor, admin, sam):
    token = token_of(admin.post(f'{sam[0]}/link').json['path'])
    def cookie(origin):
        return visitor.post('/api/session', json={'token': token}, headers={'Origin': origin}).headers['Set-Cookie']
    assert 'HttpOnly' in cookie('https://bingo.test') and 'SameSite=Lax' in cookie('https://bingo.test')
    assert 'Secure' in cookie('https://bingo.test')
    assert 'Secure' not in cookie('http://localhost:5000')


@pytest.mark.parametrize('body', [{}, {'token': ''}, {'token': 'wrong'}, {'token': None}, {'token': ['x']}])
def test_a_wrong_link_does_nothing(visitor, body):
    assert visitor.post('/api/session', json=body).status_code == 404
    assert visitor.post('/api/session/preview', json=body).status_code == 404


def test_a_made_up_cookie_does_nothing(visitor, sam):
    visitor.set_cookie(auth.COOKIE, 'wrong')
    assert visitor.get('/api/users').status_code == 401


def test_players_change_only_their_own_cards(admin, sam, kim):
    (sams, sam_device), (_, kim_device) = sam, kim
    card = f'{sams}/cards/2027'
    changes = [
        ('PUT', card, {'items': ITEMS}), ('POST', f'{card}/shuffle', {}), ('PUT', f'{card}/squares/1', {}),
        ('DELETE', f'{card}/squares/1', None), ('POST', f'{card}/reset', None), ('PATCH', sams, {'color': 'violet'}),
        ('POST', f'{sams}/device-link', None), ('DELETE', card, None),
    ]
    for method, path, body in changes:
        assert kim_device.open(path, method=method, json=body).status_code == 403, (method, path)
    assert kim_device.get(card).json['items'] == ITEMS
    for method, path, body in changes:
        assert sam_device.open(path, method=method, json=body).status_code < 300, (method, path)
    assert admin.put(card, json={'items': ITEMS}).status_code == 200


def test_players_see_each_others_photos(sam, kim):
    (url, sam_device), (_, kim_device) = sam, kim
    sam_device.post(f'{url}/cards/2027/shuffle')
    saved = sam_device.put(f'{url}/cards/2027/squares/1', json={'photos': [data_url()]}).json
    [photo] = saved['cellDetails']['1']['photos']
    assert kim_device.get(photo).status_code == 200
    assert app.test_client().get(photo).status_code == 401


def test_only_admins_manage_players(admin, sam):
    url, device = sam
    assert device.post('/api/users', json={'userName': 'Friend'}).status_code == 403
    assert device.post(f'{url}/link').status_code == 403
    assert device.delete(url).status_code == 403
    assert admin.delete(url).status_code == 204
    assert device.get('/api/users').status_code == 401
    with app.app_context():
        assert (Device.query.count(), Link.query.count()) == (1, 1)  # the admin's


def test_an_admin_cannot_delete_themselves(admin):
    me = admin.get('/api/session').json['user']['id']
    assert admin.delete(f'/api/users/{me}').status_code == 400


def test_a_new_link_replaces_the_old_one(admin, sam):
    url, old_device = sam
    first = admin.post(f'{url}/link').json['path']
    assert old_device.get('/api/users').status_code == 401
    second = admin.post(f'{url}/link').json['path']
    assert app.test_client().post('/api/session', json={'token': token_of(first)}).status_code == 404
    sign_in(second)


def test_an_admin_replacing_their_own_link_stays_signed_in(admin):
    me = admin.get('/api/session').json['user']['id']
    other_device = sign_in(admin.post(f'/api/users/{me}/device-link').json['path'])
    admin.post(f'/api/users/{me}/link')
    assert admin.get('/api/users').status_code == 200
    assert other_device.get('/api/users').status_code == 401


def test_a_device_link_works_for_an_hour(sam, monkeypatch):
    url, device = sam
    path = device.post(f'{url}/device-link').json['path']
    assert sign_in(path).get('/api/session').json['user']['name'] == 'Sam'
    assert device.get('/api/users').status_code == 200  # the first device stays signed in

    now = auth._now()
    monkeypatch.setattr(auth, '_now', lambda: now + timedelta(minutes=61))
    assert app.test_client().post('/api/session', json={'token': token_of(path)}).status_code == 404


def test_signing_out_affects_one_device(sam):
    url, device = sam
    other = sign_in(device.post(f'{url}/device-link').json['path'])
    cookie = device.get_cookie(auth.COOKIE).value
    device.delete('/api/session')
    device.set_cookie(auth.COOKIE, cookie)
    assert device.get('/api/users').status_code == 401
    assert other.get('/api/users').status_code == 200


def test_joined_says_who_has_signed_in(admin, sam):
    admin.post('/api/users', json={'userName': 'Friend'})
    assert {user['name']: user['joined'] for user in admin.get('/api/users').json} \
        == {'Ada': True, 'Sam': True, 'Friend': False}


def test_nothing_that_signs_in_is_stored(admin, sam):
    token = token_of(admin.post(f'{sam[0]}/link').json['path'])
    device = sign_in(f'/join#{token}')
    with app.app_context():
        stored = {row.token_hash for row in [*Link.query, *Device.query]}
    assert token not in stored and device.get_cookie(auth.COOKIE).value not in stored


def test_a_players_devices_saving_at_the_same_time_lose_nothing(sam):
    url, device = sam
    device.post(f'{url}/cards/2027/shuffle')
    cookie = device.get_cookie(auth.COOKIE).value

    def save(index):
        other = app.test_client()
        other.set_cookie(auth.COOKIE, cookie)
        return other.put(f'{url}/cards/2027/squares/{index}', json={}).status_code

    with ThreadPoolExecutor(8) as pool:
        assert set(pool.map(save, range(24))) == {200}
    assert device.get(f'{url}/cards/2027').json['markedCells'] == list(range(24))


def test_make_admin(visitor):
    with app.app_context():
        with pytest.raises(ValueError, match='The players are: none'):
            make_admin('Ada')
        make_admin('Ada', is_new=True)
        assert make_admin(' ada ').startswith('/join#')
        assert [(user.name, user.is_admin) for user in User.query] == [('Ada', True)]
        make_admin('Ada', is_new=True)
        with pytest.raises(ValueError, match='2 players'):
            make_admin('Ada')
