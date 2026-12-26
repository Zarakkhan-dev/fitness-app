# MEPro — single-container deployment

This repository can run the Next.js web app and Express API in one Docker
container. On Render, create **one Web Service** using the repository root as
the Docker build context and the root `Dockerfile`.

## Render setup

1. Push the `main` branch and create a Render **Web Service** from this repo.
2. Select **Docker** as the runtime. Leave the Dockerfile path as `./Dockerfile`
   and the Docker build context as the repository root.
3. Add these environment variables in Render:

   - `NODE_ENV=production`
   - `MONGODB_URI` — MongoDB Atlas connection string (use Atlas or another
     managed MongoDB; the container does not run MongoDB).
   - `JWT_ACCESS_SECRET` — a unique random secret, at least 16 characters.
   - `JWT_REFRESH_SECRET` — a different unique random secret, at least 16
     characters.
   - `CLIENT_URL` — your Render service URL, e.g.
     `https://mepro.onrender.com`.
   - `AI_ENABLED=true` (set false if you want to disable model downloads).
   - `AI_CACHE_DIR=/app/data/models`
   - `UPLOAD_DIR=/app/data/uploads`

   Render supplies the public `PORT`; the container uses it for Next.js.
   Express listens internally on `5000`. Do not set Render's `PORT` to 5000.
   Do not set `NEXT_PUBLIC_API_BASE_URL` to a localhost or backend URL.

4. For durable uploads and downloaded AI models, attach a Render persistent
   disk mounted at `/app/data`. Without a persistent disk these files are
   ephemeral and may be lost on redeploy/restart.
5. Deploy. The public site is served by Next.js; `/api/*` and `/health` are
   reverse-proxied internally to Express. Configure Render's health check path
   as `/health`.

## Required secrets

Generate independent secrets locally:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Run it twice; use one output for each JWT secret. Never commit real secrets or
a production `.env` file.

## Local Docker

Create a root `.env` with the variables above, then run:

```bash
docker compose up --build
```

Open http://localhost:10000. The Compose file persists uploads and model cache
in a named Docker volume. To run without Compose:

```bash
docker build -t mepro .
docker run --env-file .env -p 10000:10000 -v mepro-data:/app/data mepro
```

## Architecture and operational notes

- One container runs Next.js on Render's `PORT` and Express on internal port
  `5000`; Next.js rewrites proxy API calls to Express.
- The browser calls the same-origin `/api` path, avoiding hard-coded service
  hostnames and browser CORS issues.
- MongoDB is external. Use MongoDB Atlas and allow Render outbound access.
- The AI model is downloaded on demand into `AI_CACHE_DIR`. First model
  initialisation can take time and needs outbound network access and disk space.
  Set `AI_ENABLED=false` to avoid this download; the API's rule-based fallback
  remains available.
- Render's filesystem is ephemeral unless a persistent disk is attached.
  Attach one at `/app/data` to retain uploads and model cache.
- This single-container pattern is suitable for a modest deployment. For
  horizontal scaling, move scheduled jobs to a single worker and rate-limit
  state to a shared store; the backend README documents the in-memory limiter.

## Deployment files

- `Dockerfile` — multi-stage image for both apps.
- `docker-entrypoint.sh` — starts both processes and shuts them down together.
- `.dockerignore` — keeps local dependencies, build output and secrets out.
- `docker-compose.yml` — optional local run with persistent volume.
