# BeeFlix MVP

## Overview
This MVP provides:
- Activity introduction (image + text)
- Activity enrollment
- Queue/progress display (Redis-backed simulated progress)
- Result display (video/image/text) with download + share
- Tracking (埋点) events + basic stats

## Tech Stack
- Frontend: React (Vite)
- Backend: Django + DRF + SimpleJWT
- Queue/progress: Redis
- Reverse proxy: Nginx
- Containerization: Docker Compose

## Run (Docker)
1. Start services

```bash
docker compose up --build
```

2. Open
- http://localhost:8080

## Local Development (without Docker)

### Backend
1. Create venv and install deps

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r backend/requirements.txt
```

2. Start Redis (required for queue/progress)

```bash
docker run --rm -p 6379:6379 redis:7-alpine
```

3. Run migrations + seed demo data

```bash
python backend/manage.py makemigrations api
python backend/manage.py migrate
python backend/manage.py seed_demo
python backend/manage.py createsuperuser
```

4. Start server

```bash
(Optional) export REDIS_URL=redis://localhost:6379/0
DEBUG=1 python backend/manage.py runserver 0.0.0.0:8000
```

Backend URLs:
- http://localhost:8000/api/activities
- http://localhost:8000/admin/

### Frontend
1. Install deps

```bash
cd frontend
npm install
```

2. Run dev server

```bash
npm run dev
```

Frontend URL:
- http://localhost:5173

Notes:
- In Docker mode, Nginx proxies `/api/` for you.
- In local dev mode, you can either:
  - Access backend directly via `http://localhost:8000/api/...`, or
  - Add a Vite dev proxy for `/api` if you want the frontend to call relative `/api/...`.

## Backend API (brief)
- `POST /api/auth/register` `{ identifier, password }`
- `POST /api/auth/login` `{ identifier, password }`
- `GET /api/activities`
- `GET /api/activities/:id`
- `POST /api/activities/:id/enroll` `{ participant_uuid, display_name }`
- `GET /api/activities/:id/progress?participant_uuid=...`
- `POST /api/track/events` `{ event_name, participant_uuid?, activity?, page?, metadata? }`

## Notes
- On container boot, backend runs migrations and seeds a demo activity with id=1.
- Progress is simulated (each poll triggers a tick for the head of the queue) to keep this MVP self-contained.
