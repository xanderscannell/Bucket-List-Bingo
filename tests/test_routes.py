import pytest

from app import app


@pytest.fixture
def client(client, tmp_path, monkeypatch):
    """A client of an app with a built frontend"""
    (tmp_path / 'index.html').write_text('<title>Bingo</title>')
    monkeypatch.setattr(app, 'static_folder', str(tmp_path))
    return client


@pytest.mark.parametrize('path', ['/', '/everyone', '/cards/user_1/2027', '/apiary'])
def test_client_side_paths_load_the_app(client, path):
    response = client.get(path)
    assert response.status_code == 200
    assert b'<title>Bingo' in response.data


@pytest.mark.parametrize('method', ['get', 'post', 'put', 'patch', 'delete'])
def test_unknown_api_paths_are_json_404s(client, method):
    response = getattr(client, method)('/api/nope/nothing')
    assert response.status_code == 404
    assert 'error' in response.json


def test_a_missing_player_or_asset_is_not_the_page(client):
    assert 'error' in client.get('/api/users/nobody').json
    assert client.get('/static/assets/old.js').status_code == 404


def test_known_api_paths_still_win(client):
    assert client.get('/api/health').json == {'status': 'ok'}
