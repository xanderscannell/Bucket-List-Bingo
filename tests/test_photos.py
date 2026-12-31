import base64
from io import BytesIO

import pytest
from PIL import Image

from app import app
from conftest import ITEMS, data_url
from models import Photo


def save(client, sam, photos, square=4, year=2026):
    return client.put(f'{sam}/cards/{year}/squares/{square}', json={'date': '2026-05-01', 'photos': photos})


def saved_urls(client, sam, photos, **kwargs):
    square = kwargs.get('square', 4)
    return save(client, sam, photos, **kwargs).json['cellDetails'][str(square)]['photos']


def photo_count():
    with app.app_context():
        return Photo.query.count()


def test_a_photo_is_stored_and_served_unchanged(client, sam):
    original = data_url()
    [url] = saved_urls(client, sam, [original])
    assert url.startswith('/api/photos/')

    response = client.get(url)
    assert response.mimetype == 'image/jpeg'
    assert response.data == base64.b64decode(original.split(',')[1])
    assert 'immutable' in response.headers['Cache-Control']


def test_a_photo_has_a_thumbnail(client, sam):
    [url] = saved_urls(client, sam, [data_url(1200, 900)])
    with Image.open(BytesIO(client.get(f'{url}/thumb').data)) as image:
        assert image.size == (480, 360)


def test_the_feed_has_urls(client, sam):
    [url] = saved_urls(client, sam, [data_url()])
    [activity] = client.get('/api/activity/feed').json
    assert activity['photos'] == [url]
    assert activity['photoThumbnail'] == f'{url}/thumb'


def test_editing_keeps_adds_and_deletes_photos(client, sam):
    first, second = saved_urls(client, sam, [data_url(), data_url(color='blue')])
    kept, added = saved_urls(client, sam, [second, data_url(color='green')])
    assert kept == second
    assert client.get(first).status_code == 404
    assert client.get(kept).status_code == client.get(added).status_code == 200


@pytest.mark.parametrize('photo', [
    'hello',
    'data:image/jpeg;base64,not base64!',
    'data:image/jpeg;base64,aGVsbG8=',
    'data:image/svg+xml;base64,PHN2Zy8+',
    'https://example.com/photo.jpg',
])
def test_what_is_not_a_photo_is_refused(client, sam, photo):
    [url] = saved_urls(client, sam, [data_url()])
    assert save(client, sam, [photo]).status_code == 400
    assert client.get(url).status_code == 200


def test_a_photo_cannot_be_put_on_a_second_square(client, sam):
    """Else deleting it from one square would break the other"""
    [url] = saved_urls(client, sam, [data_url()])
    assert save(client, sam, [url], square=5).status_code == 400


def test_photos_go_with_their_square_card_or_player(client, sam):
    client.put(f'{sam}/cards/2027', json={'items': ITEMS})
    client.post(f'{sam}/cards/2027/shuffle')
    save(client, sam, [data_url()], square=1)
    save(client, sam, [data_url()], square=2)
    save(client, sam, [data_url()], year=2027)
    save(client, sam, [data_url()], square=5, year=2027)
    assert photo_count() == 4
    client.delete(f'{sam}/cards/2026/squares/1')
    assert photo_count() == 3
    client.delete(f'{sam}/cards/2027')
    assert photo_count() == 1
    client.delete(sam)
    assert photo_count() == 0


def test_an_unknown_photo_is_not_found(client):
    assert client.get('/api/photos/nope').status_code == 404
    assert client.get('/api/photos/nope/thumb').status_code == 404
