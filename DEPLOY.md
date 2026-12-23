# Deploying Vi-Sahay 2.0

The app is one Node server plus one SQLite file. Run it anywhere that can run a Docker container **and keep a small disk**.

> It will not work on plain serverless hosting (for example default Vercel), because SQLite needs a disk that survives restarts.

## Docker

```bash
docker build -t vi-sahay-v2 .
docker run -d -p 3000:3000 -v visahay-data:/data \
  -e GEMINI_API_KEY=your-key-optional \
  vi-sahay-v2
```

- Open http://localhost:3000. Health check: `/api/health`.
- Data lives in the `visahay-data` volume (`/data/visahay.db`). Delete the volume to reset.
- Without `GEMINI_API_KEY` the offline rule-based triage is used. Keys go in environment variables only, never in the code.

CI builds this image and checks `/api/health` on every change.

## Hosts that fit

Any host with Docker plus a persistent volume, for example Fly.io, Railway, Render (with a disk) or a small VPS. Check each provider's current free tier and prices yourself before relying on it. Run **one** instance only: live updates and rate limits are in memory.

## Before showing it to real people

- Add sign-in for volunteers, as described in the README limits.
- Have a trained responder review `src/lib/assistant/guidance.ts`.
- Keep the demo banner: it is not a real emergency service.
