# Tunist

**A microservice music-streaming platform with emotion-aware recommendations.**

Stream albums, like songs, search the catalogue, and get "Mood Mix" picks from a
machine-learning recommender. Admins upload and manage music from a built-in studio.

Demo video: https://drive.google.com/file/d/1Qt5BZbVh2hFJkrwbQpHW1ksAJGEmLc16/view?usp=sharing

![React](https://img.shields.io/badge/React_19-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind_4-06B6D4?logo=tailwindcss&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Express](https://img.shields.io/badge/Express_5-000000?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?logo=mongodb&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/Neon_Postgres-4169E1?logo=postgresql&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-FF4438?logo=redis&logoColor=white)
![Cloudinary](https://img.shields.io/badge/Cloudinary-3448C5?logo=cloudinary&logoColor=white)
![Python](https://img.shields.io/badge/Flask_+_scikit--learn-3776AB?logo=python&logoColor=white)

---

## Features

- **Accounts:** sign up / log in with JWT auth, bcrypt-hashed passwords, rate-limited
  auth endpoints, and sessions that survive page reloads.
- **Music player:** one global player with a queue, next/previous, shuffle,
  repeat-one/all, seek, volume (remembered), a space-bar shortcut, and lock-screen
  controls via the Media Session API. Playback continues while you browse.
- **Library:** albums, album pages with track lists, and instant search across
  songs and albums.
- **Liked Songs:** heart any song. Likes are stored per user and update instantly
  (optimistic UI with rollback).
- **Mood Mix (ML):** pick a mood, optionally filter by tempo/energy/danceability,
  and get recommendations from a PCA + cosine-similarity model trained on 237k
  songs. "Find similar songs" works for any pick, and picks that exist in the
  Tunist library can be played directly.
- **Admin Studio:** create albums, upload songs (with live upload progress) into
  any album, change covers, and delete content. Deleting also removes the files
  from Cloudinary.
- **Performance:** Redis read-through cache on the catalogue; covers served as
  resized WebP/AVIF through Cloudinary transformations (about 90× smaller than
  the originals).
- **Responsive:** a desktop sidebar layout and a mobile drawer with a compact
  player.

## Architecture

```mermaid
flowchart LR
  FE[React SPA<br/>Vite + Tailwind] -->|login, profile, likes| US[user_service<br/>Express + MongoDB]
  FE -->|albums, songs| SS[song_service<br/>Express + Postgres]
  FE -->|uploads, deletes| AS[admin_service<br/>Express + Postgres]
  FE -->|mood mix| RS[recommendation_model<br/>Flask + scikit-learn]
  AS -->|"verify token (GET /user/me)"| US
  SS <-->|cache| R[(Redis)]
  AS -->|invalidate cache| R
  AS -->|audio + images| C[(Cloudinary)]
  SS --- PG[(Neon Postgres)]
  AS --- PG
  US --- M[(MongoDB Atlas)]
```

| Service | Port (local) | Responsibility | Storage |
| --- | --- | --- | --- |
| `user_service` | 3000 | Auth (JWT), profile, liked songs | MongoDB |
| `song_service` | 5000 | Public read API for albums and songs | Postgres + Redis cache |
| `admin_service` | 4000 | Admin-only uploads and deletes | Postgres, Cloudinary, Redis |
| `recommendation_model` | 5005 | Emotion-based and similar-song recommendations | Pickled model |
| `frontend` | 5173 | React single-page app | none |

Only the user service holds the JWT secret. The admin service checks each request
by calling `GET /user/me` on the user service, then requires `role === "admin"`.

## Getting started (local)

Prerequisites: Node 18+, Python 3.10+, plus a MongoDB URI, a Neon Postgres URL,
and a Cloudinary account. Redis is optional.

```bash
# each Node service
cd user_service && npm install && npm run dev      # likewise song_service, admin_service

# recommender
cd recommendation_model && pip install -r requirements.txt && python enhanced_recommendation_api.py

# frontend: uses the deployed services by default.
cd frontend && npm install && npm run dev
# To use your local services instead: cp .env.example .env.local and uncomment the URLs.
```

### Environment variables

**user_service**

| Variable | Required | Notes |
| --- | --- | --- |
| `MONGO_URI` | yes | MongoDB connection string (database `Spotify`) |
| `JWT_SEC` | yes | Secret for signing tokens (`JWT_SECRET` also accepted) |
| `ADMIN_EMAILS` | no | Comma-separated emails that get the admin role on signup/login |
| `JWT_EXPIRES_IN` | no | Default `7d` |
| `CORS_ORIGINS` | no | Comma-separated allowlist, supports `*.vercel.app`. Unset = allow all |

**song_service**: `DB_URL` (required); optional `REDIS_HOST`, `REDIS_PORT` (default 11403), `REDIS_PASSWORD`, `CORS_ORIGINS`.

**admin_service**: `DB_URL`, `USER_URL` (user service base URL), `CLOUD_NAME`,
`CLOUD_API_KEY`, `CLOUD_API_SECRET` (all required); optional Redis variables and `CORS_ORIGINS`.

**frontend** (all optional): `VITE_USER_SERVICE_URL`, `VITE_SONG_SERVICE_URL`,
`VITE_ADMIN_SERVICE_URL`, `VITE_RECOMMENDATION_SERVICE_URL`.

> Allowing all origins is safe here: auth uses a `token` header, not cookies, so
> other sites cannot ride on a user's session. Set `CORS_ORIGINS` to lock it down anyway.

## Deployment

- **Node services (Render):** build command `npm install && npm run build`, start command `npm start`.
  Compiled `dist/` is also committed, so `npm install` alone works too.
- **Recommender (Render):** build `pip install -r requirements.txt`, start
  `python enhanced_recommendation_api.py`. It binds to Render's `$PORT`.
- **Frontend (Vercel / Netlify / Render static):** build `npm run build`, output `dist`.
  `vercel.json` and `public/_redirects` handle client-side routes.
- **Making yourself an admin:** add your email to `ADMIN_EMAILS` on the user service,
  then log in again.

Free-tier services sleep when idle. The first request can take about 50 s, and the
UI shows a "waking up the servers" message while it waits.

## API reference

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| POST | `user/api/v1/user/register` | none | `{name, email, password}` returns `{user, token}` |
| POST | `user/api/v1/user/login` | none | `{email, password}` returns `{user, token}` |
| GET | `user/api/v1/user/me` | token | Current user |
| PATCH | `user/api/v1/user/me` | token | Update `{name}` |
| POST | `user/api/v1/song/:id` | token | Toggle liked song |
| GET | `song/api/v1/album/all` | none | Albums with `song_count` |
| GET | `song/api/v1/album/:id` | none | `{album, songs}` |
| GET | `song/api/v1/song/all` | none | Songs with album title/cover |
| GET | `song/api/v1/song/:id` | none | Single song |
| GET | `admin/api/v1/albums`, `/songs` | admin | Admin listings |
| POST | `admin/api/v1/album/new` | admin | multipart `title, description, file(image)` |
| POST | `admin/api/v1/song/new` | admin | multipart `title, description, album, file(audio)` |
| POST | `admin/api/v1/song/:id` | admin | multipart `file(image)`, sets the song cover |
| DELETE | `admin/api/v1/album/:id`, `/song/:id` | admin | Delete (and clean up Cloudinary) |
| POST | `rec/api/recommend` | none | `{emotion, num_recommendations, filters}` |
| POST | `rec/api/similar` | none | `{artist, song, num_recommendations}` |

Authenticated requests send the JWT as a `token: <jwt>` header (`Authorization: Bearer <jwt>` also works).
