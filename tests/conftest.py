import base64
import os
import sys
import tempfile
from io import BytesIO
from pathlib import Path

import pytest
from PIL import Image

ROOT = Path(__file__).parent.parent
sys.path.insert(0, str(ROOT))

# app.py opens its database when it is imported, so point it at a throwaway one first
_folder = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
os.environ['DATABASE_URL'] = f'sqlite:///{Path(_folder.name).as_posix()}/test.db'

from app import app  # noqa: E402
from models import db  # noqa: E402

ITEMS = [f'Item {i}' for i in range(24)]


@pytest.fixture
def client():
    with app.app_context():
        db.drop_all()
        db.create_all()
    return app.test_client()


@pytest.fixture
def sam(client):
    """A player with a shuffled 2026 card, still in the order of ITEMS. Returns the URL of the player."""
    response = client.post('/api/users', json={'userName': 'Sam', 'year': 2026, 'items': ITEMS})
    url = f"/api/users/{response.json['user']['id']}"
    client.post(f'{url}/cards/2026/shuffle', json={'items': ITEMS})
    return url


def data_url(width=1200, height=900, color='red', format='JPEG'):
    output = BytesIO()
    Image.new('RGB', (width, height), color).save(output, format)
    return f'data:image/{format.lower()};base64,{base64.b64encode(output.getvalue()).decode()}'
