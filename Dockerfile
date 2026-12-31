FROM node:24-slim AS frontend

WORKDIR /frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend ./
RUN npm test && npm run build

FROM python:3.13-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    DATABASE_URL=sqlite:////data/bingo.db

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY *.py ./
COPY --from=frontend /frontend/dist ./frontend/dist

# Fixed uid so the host's data directory can be given to it (chown 10001:10001).
RUN useradd --uid 10001 --no-create-home app
USER app

EXPOSE 5000

HEALTHCHECK --interval=10s --timeout=5s --start-period=80s --retries=3 \
    CMD ["python", "-c", "import urllib.request; urllib.request.urlopen('http://127.0.0.1:5000/api/health', timeout=4)"]

# The long timeout and start period leave time for migrations.py, which runs
# before the app answers. deploy.sh gives up after 90 seconds.
# One worker with threads: SQLite allows a single writer, and app.py creates
# tables at import, which several workers would race to do on a new database.
CMD ["gunicorn", "app:app", "--bind", "0.0.0.0:5000", "--workers", "1", "--threads", "8", "--timeout", "120", "--access-logfile", "-"]
