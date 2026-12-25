# Run mini-RAG in Docker

## First time

In `docker/`:

1. Copy each `env/.env.example.*` to the same name without `.example`, and fill it in. The Postgres password goes in `.env.app` too.
2. Copy `minirag/alembic.example.ini` to `minirag/alembic.ini`, and put the Postgres password in it. The build needs this file.
3. Run `docker compose up -d --build`.

| Address | Shows |
|---|---|
| http://localhost | The website |
| http://localhost:8025 | Mailpit, which catches every email |
| http://localhost:8000/docs | The API, from this machine only |

After recreating the `fastapi` or `web` container, run `docker compose restart nginx`. It keeps the old address otherwise.

## Before using a public server

- Serve the site over HTTPS, and set `COOKIE_SECURE=true` in `env/.env.app`. With `false`, the browser also sends the session cookie over plain `http`, where others on the network can read it.
- Set your own `SECRET_KEY` and new passwords. The passwords in the example files are public.
- Close the ports that only the containers need. Postgres (5432), Qdrant, Prometheus, Grafana and the exporters are open to the network.
- Replace Mailpit with a real mail server, in the `SMTP_` settings.
