"""Checks on what clients send. Each returns the clean value or ends the request with a 400."""
from datetime import date

from flask import abort, request

ITEM_COUNT = 24
MAX_ITEM_LENGTH = 200
MAX_NAME_LENGTH = 100
MAX_NOTES_LENGTH = 5000
MAX_PHOTOS = 20


def json_body():
    """The request's JSON object, or an empty one if it has no body"""
    data = request.get_json(silent=True) if request.get_data() else {}
    if not isinstance(data, dict):
        abort(400, 'The request body must be a JSON object')
    return data


def _text(value, field, max_length):
    if not isinstance(value, str) or len(value.strip()) > max_length:
        abort(400, f'{field} must be text of at most {max_length} characters')
    return value.strip()


def clean_name(value):
    name = _text(value, 'userName', MAX_NAME_LENGTH)
    if not name:
        abort(400, 'userName is required')
    return name


def clean_year(value):
    if type(value) is not int or not 2000 <= value <= 2100:
        abort(400, 'year must be a year between 2000 and 2100')
    return value


def clean_items(value):
    """The items of a card. In a draft, those not written yet are empty strings."""
    if not isinstance(value, list) or len(value) != ITEM_COUNT:
        abort(400, f'items must be a list of {ITEM_COUNT} texts')
    return [_text(item, 'Each item', MAX_ITEM_LENGTH) for item in value]


def clean_square(data):
    """The details of a completed square. All of them are optional."""
    day = data.get('date') or None
    if day is not None:
        try:
            valid = date.fromisoformat(day).isoformat() == day
        except (TypeError, ValueError):
            valid = False
        if not valid:
            abort(400, 'date must look like 2027-01-31')

    photos = data.get('photos') or []
    if (not isinstance(photos, list) or len(photos) > MAX_PHOTOS
            or not all(isinstance(photo, str) for photo in photos)):
        abort(400, f'photos must be a list of at most {MAX_PHOTOS} data URLs or photo URLs')

    return {'date': day, 'notes': _text(data.get('notes') or '', 'notes', MAX_NOTES_LENGTH), 'photos': photos}
