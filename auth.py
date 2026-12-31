"""Signing in with personal links.

A player opens their link once on each device. The link's token is exchanged
for a cookie, which keeps the device signed in. Tokens are long and random,
and only their hashes are stored, so a backup can't be used to sign in.

The token is in the part of the link after the #, which browsers don't send.
That keeps it out of server logs, and away from chat apps that preview links.
"""
import hashlib
import secrets
from datetime import datetime, timedelta, timezone

from flask import Blueprint, abort, g, jsonify, request

from models import Device, Link, User, db
from validation import json_body

COOKIE = 'device'
COOKIE_AGE = timedelta(days=365)
DEVICE_LINK_AGE = timedelta(hours=1)

auth_routes = Blueprint('auth', __name__)

# These work without signing in. Everything else under /api/ needs it.
PUBLIC_ENDPOINTS = {'health', 'auth.get_session', 'auth.preview_link', 'auth.sign_in', 'auth.sign_out'}


def _hash(token):
    return hashlib.sha256(token.encode()).hexdigest()


def _now():
    return datetime.now(timezone.utc).replace(tzinfo=None)  # as SQLite stores it


def signed_in_user():
    """The user this request's device is signed in as, or None"""
    token = request.cookies.get(COOKIE)
    return token and User.query.join(Device).filter(Device.token_hash == _hash(token)).first()


def check_access():
    """Before each API request: players see everything, and change only what is theirs. Admins change anything."""
    if not request.path.startswith('/api/') or request.endpoint in PUBLIC_ENDPOINTS:
        return
    user = signed_in_user()
    if not user:
        abort(401, 'Open your personal link to sign in')
    g.user_id, g.is_admin = user.id, bool(user.is_admin)
    # End the read, so that a write can start with a fresh view (see lock_progress_or_404)
    db.session.rollback()

    if request.method not in ('GET', 'HEAD', 'OPTIONS'):
        owner = (request.view_args or {}).get('user_id')
        if not g.is_admin and owner != g.user_id:
            abort(403, 'You can only change your own cards')


def require_admin():
    if not g.is_admin:
        abort(403, 'Only an admin can do this')


def create_link(user_id, expires_at=None):
    """Make a link for a user and return its path. The caller commits."""
    token = secrets.token_urlsafe(32)
    db.session.add(Link(token_hash=_hash(token), user_id=user_id, expires_at=expires_at))
    return f'/join#{token}'


def _find_link():
    token = json_body().get('token')
    link = isinstance(token, str) and db.session.get(Link, _hash(token))
    if not link or (link.expires_at and link.expires_at < _now()):
        abort(404, 'This link does not work any more. Ask for a new one.')
    return link


def _session_response(user, token=None):
    response = jsonify({'user': user and user.to_dict(), 'isAdmin': bool(user and user.is_admin)})
    if token:
        response.set_cookie(
            COOKIE, token, max_age=COOKIE_AGE, httponly=True, samesite='Lax',
            # The proxy in front hides whether this is HTTPS, but the browser says so
            secure=request.is_secure or request.headers.get('Origin', '').startswith('https:')
        )
    return response


@auth_routes.route('/api/session', methods=['GET'])
def get_session():
    """Who this device is signed in as"""
    return _session_response(signed_in_user())


@auth_routes.route('/api/session/preview', methods=['POST'])
def preview_link():
    """Whose link this is, without using it"""
    return jsonify({'name': _find_link().user.name})


@auth_routes.route('/api/session', methods=['POST'])
def sign_in():
    """Sign this device in with the token of a link"""
    user = _find_link().user
    _forget_this_device()
    token = secrets.token_urlsafe(32)
    db.session.add(Device(token_hash=_hash(token), user=user))
    db.session.commit()
    return _session_response(user, token)


@auth_routes.route('/api/session', methods=['DELETE'])
def sign_out():
    _forget_this_device()
    db.session.commit()
    response = _session_response(None)
    response.delete_cookie(COOKIE)
    return response


def _forget_this_device():
    Device.query.filter_by(token_hash=_hash(request.cookies.get(COOKIE, ''))).delete()


@auth_routes.route('/api/users/<user_id>/link', methods=['POST'])
def replace_link(user_id):
    """Make a user's personal link. Their earlier links stop working and their devices are signed out,
    except the one making this request."""
    require_admin()
    db.get_or_404(User, user_id)
    Link.query.filter_by(user_id=user_id).delete()
    Device.query.filter(
        Device.user_id == user_id, Device.token_hash != _hash(request.cookies.get(COOKIE, ''))).delete()
    path = create_link(user_id)
    db.session.commit()
    return jsonify({'path': path}), 201


@auth_routes.route('/api/users/<user_id>/device-link', methods=['POST'])
def create_device_link(user_id):
    """Make a link for one more device, which works for an hour"""
    db.get_or_404(User, user_id)
    Link.query.filter(Link.expires_at < _now()).delete()
    path = create_link(user_id, _now() + DEVICE_LINK_AGE)
    db.session.commit()
    return jsonify({'path': path}), 201
