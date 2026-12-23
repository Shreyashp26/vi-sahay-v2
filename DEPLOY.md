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

## Fly.io, step by step (`fly.toml` is in the repo)

You need a Fly account (it asks for a card; check current prices and free allowances yourself). Run these on your Mac:

```bash
brew install flyctl
fly auth login
fly launch --no-deploy --copy-config      # say yes to using fly.toml, pick a unique app name
fly volumes create visahay_data --size 1 --region fra   # one volume = one machine, which is what we want
fly secrets set BOOTSTRAP_VOLUNTEERS='u-delhi:yourname:a-long-password-here'
fly secrets set GEMINI_API_KEY=your-key   # optional
fly deploy --ha=false
```

- `BOOTSTRAP_VOLUNTEERS` format is `unitId:username:password,...` (see `.env.example`). Use your own long password and never commit it.
- Then open `https://<app>.fly.dev` and sign in at `/volunteer`.
- The first request after a deploy can be slow while the container starts. Keep it at one machine.
- Ollama cannot run on this small machine; on a server use Gemini or the offline rules.

## Before showing it to real people

- Have a trained responder review `src/lib/assistant/guidance.ts`.
- Keep the demo banner: it is not a real emergency service.
