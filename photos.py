"""Photos live in their own table and are served from their own URLs.

They are in the database rather than in files because the deploy's backup
copies only the database. Card data refers to a photo by its URL.
"""
import base64
import re
import uuid
from io import BytesIO

from flask import Blueprint, Response, abort
from PIL import Image, ImageOps

from models import Photo, db

THUMBNAIL_SIZE = 480
# Photos are served as these types only. SVG isn't one, as it can run scripts.
MIME_TYPES = {'JPEG': 'image/jpeg', 'PNG': 'image/png', 'WEBP': 'image/webp', 'GIF': 'image/gif'}

photo_routes = Blueprint('photos', __name__)


def new_photo_id():
    return uuid.uuid4().hex


def photo_url(photo_id):
    return f'/api/photos/{photo_id}'


def parse_data_url(url):
    """Split a base64 data URL into its MIME type and bytes. Raises ValueError if it isn't one."""
    match = re.match(r'data:([\w.+/-]+);base64,', url)
    if not match:
        raise ValueError('not a base64 data URL')
    return match[1], base64.b64decode(url[match.end():], validate=True)


def read_image(data):
    """Return an image's MIME type and a JPEG thumbnail. Raises ValueError if it can't be read."""
    try:
        with Image.open(BytesIO(data), formats=list(MIME_TYPES)) as image:
            mime_type = MIME_TYPES[image.format]
            # Lets the JPEG decoder skip detail that the thumbnail won't have
            image.draft('RGB', (THUMBNAIL_SIZE, THUMBNAIL_SIZE))
            thumbnail = ImageOps.exif_transpose(image).convert('RGB')
            thumbnail.thumbnail((THUMBNAIL_SIZE, THUMBNAIL_SIZE))
    except (OSError, SyntaxError, Image.DecompressionBombError) as error:
        raise ValueError('not a readable image') from error
    output = BytesIO()
    thumbnail.save(output, 'JPEG', quality=80)
    return mime_type, output.getvalue()


def save_photos(user_id, year, photos, current):
    """Turn a square's new list of photos into a list of URLs. The caller commits.

    Each photo is a data URL, which is stored, or a URL from `current`, the
    list being replaced. Photos that are no longer listed are deleted.
    """
    urls = []
    for photo in photos:
        if photo in current:
            urls.append(photo)
            continue
        try:
            _, data = parse_data_url(photo)
            mime_type, thumbnail = read_image(data)
        except ValueError:
            abort(400, 'Each photo must be a JPEG, PNG, WebP or GIF as a data URL, or the URL of a photo already on this square')
        photo_id = new_photo_id()
        db.session.add(Photo(id=photo_id, user_id=user_id, year=year, mime_type=mime_type, thumbnail=thumbnail, data=data))
        urls.append(photo_url(photo_id))

    delete_photos(url for url in current if url not in urls)
    return urls


def delete_photos(urls):
    ids = [url.rsplit('/', 1)[-1] for url in urls]
    Photo.query.filter(Photo.id.in_(ids)).delete()


def _image_response(data, mime_type):
    response = Response(data, mimetype=mime_type)
    # A photo never changes: editing a square makes new ones
    response.headers['Cache-Control'] = 'private, max-age=31536000, immutable'
    response.headers['X-Content-Type-Options'] = 'nosniff'
    return response


@photo_routes.route('/api/photos/<photo_id>')
def get_photo(photo_id):
    """The photo as it was uploaded"""
    photo = db.get_or_404(Photo, photo_id)
    return _image_response(photo.data, photo.mime_type)


@photo_routes.route('/api/photos/<photo_id>/thumb')
def get_thumbnail(photo_id):
    """The photo as a JPEG of at most 480 by 480 pixels"""
    thumbnail = db.session.query(Photo.thumbnail).filter_by(id=photo_id).first_or_404().thumbnail
    if thumbnail is None:
        # Photos from before this table existed get theirs the first time it is needed
        photo = db.session.get(Photo, photo_id)
        try:
            _, thumbnail = read_image(photo.data)
        except ValueError:
            return _image_response(photo.data, photo.mime_type)
        photo.thumbnail = thumbnail
        db.session.commit()
    return _image_response(thumbnail, 'image/jpeg')
