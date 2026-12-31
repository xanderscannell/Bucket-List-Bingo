"""Make a player an admin and print a link that signs them in.

    python make_admin.py "Sam"          an existing player
    python make_admin.py "Sam" --new    a new player, such as the first one

Only someone with access to the server can run this. The admin can make
everyone else's links in the app. Run it again if an admin loses their link.
"""
import argparse
import sys

from app import app, new_user
from auth import create_link
from models import User, db


def make_admin(name, is_new=False):
    """Returns the path of the link. Raises ValueError if it isn't clear who is meant."""
    if is_new:
        user = new_user(name)
    else:
        users = User.query.all()
        matches = [user for user in users if user.name.casefold() == name.strip().casefold()]
        if len(matches) != 1:
            names = ', '.join(sorted(user.name for user in users)) or 'none'
            raise ValueError(f'{len(matches)} players are called "{name}". The players are: {names}')
        user = matches[0]
    user.is_admin = True
    db.session.flush()
    path = create_link(user.id)
    db.session.commit()
    return path


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='Make a player an admin and print their link')
    parser.add_argument('name')
    parser.add_argument('--new', action='store_true', help='create the player')
    args = parser.parse_args()
    with app.app_context():
        try:
            path = make_admin(args.name, args.new)
        except ValueError as error:
            sys.exit(str(error))
    print("Open this after your site's address, for example https://example.com/join#...", file=sys.stderr)
    print(path)
