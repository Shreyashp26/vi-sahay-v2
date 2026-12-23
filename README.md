# Vi-Sahay 2.0

**Disaster help requests, read by AI and routed to the nearest NSS/NCC volunteer unit.**

Vi-Sahay 2.0 is a full rebuild of [Vi-Sahay](https://github.com/Shreyashp26/Vi-sahay), a disaster alert system I co-authored for VIVA TechNext 2023 ([paper](https://www.researchgate.net/publication/373360315_Vi-Sahay_A_Comprehensive_Disaster_Alert_and_Communication_System)). The 2023 version was a PHP website that sent an SMS through a paid service. This version adds AI triage, live maps and chat, and runs with no paid service and no API key.

> **Demo project, not a real emergency service.** The 12 volunteer units are fictional. Donations are a fake demo: no payment, no card data. In an emergency call **112**.

## Screenshots

Taken from the running app with demo data (the fictional Andheri unit and a made-up citizen).

| | |
|---|---|
| **1. Home** | **2. Citizen asks for help** (voice, location, three languages) |
| ![Home](docs/screenshots/01-home.png) | ![Help form](docs/screenshots/02-help-form.png) |
| **3. Request sent: AI triage, tips, tracking link** | **4. Volunteer sign-in** |
| ![Tracking page](docs/screenshots/03-track-request.png) | ![Volunteer login](docs/screenshots/04-volunteer-login.png) |
| **5. Volunteer dashboard** | **6. Accepted, with chat to the citizen** |
| ![Dashboard](docs/screenshots/05-volunteer-dashboard.png) | ![Accept and chat](docs/screenshots/06-volunteer-accept-and-chat.png) |
| **7. Citizen sees the update live** | **8. Safety assistant (answers from notes)** |
| ![Citizen update](docs/screenshots/07-citizen-sees-update.png) | ![Safety assistant](docs/screenshots/08-safety-assistant.png) |
| **9. Live feed** | **10. Donation (demo only)** |
| ![Live feed](docs/screenshots/09-live-feed.png) | ![Donate](docs/screenshots/10-donate-demo.png) |

**Phone layout** (390 px wide): ![Mobile help form](docs/screenshots/11-mobile-help.png)

Two things to know about these pictures. The map background is blank grey because the machine that took them could not download OpenStreetMap tiles; on a normal internet connection the map shows. And the live feed (9) shows its fallback: the free weather service refused requests from that machine, so only the earthquake list appears and the page says the weather source is unavailable. That is the "one failing source never hides the others" behaviour working, not the finished look.

## What it does

1. **Citizen** opens `/help`, types or speaks (English, Hindi, Marathi) and shares a location. No account.
2. **AI triage** returns disaster type, urgency (1 low to 4 critical), head-count, needs and language, plus short safety tips.
3. The request is **routed to the nearest unit** (great-circle distance). Most urgent first.
4. **Volunteers** sign in at `/volunteer/login` (accounts live in the database, one unit per account, passwords hashed with scrypt, 12-hour sessions in an HttpOnly cookie). They see a live map and list, accept, chat and mark progress. The citizen follows each step on a private tracking link and gets the replies live.
5. Volunteers are warned when other **open reports of the same type, within 1 km and 6 hours,** may be the same incident. Reports are flagged, never hidden or merged.
6. **/live** shows what is happening in India: weather in major cities, earthquakes (USGS), disaster alerts (GDACS, UN/EU) and rain, wind and heat alerts worked out from the forecast (rain bands follow the IMD categories). Free sources, no key, cached for 10 minutes, and one failing source never hides the others. Forecasts are model data, not official warnings.
7. On the tracking page the citizen can ask **safety questions**. Answers come only from 15 curated notes (`src/lib/assistant/guidance.ts`) found with BM25 keyword search. Optionally (`OLLAMA_EMBED_MODEL` for a free local model, or a Gemini key) it also searches by meaning with embeddings and merges both rankings (reciprocal rank fusion), so a paraphrase can find a note that shares no words with it. You can add your own `.md`/`.txt` passages with `KNOWLEDGE_DIR`; they are chunked and searched too. With a Gemini key the model writes a short answer and must cite note ids it was given. A citation to anything else, or any error, falls back to showing the notes as they are.
8. `/donate` is a demo pledge flow.

## The AI part, and why it is built this way

| Decision | Why |
|---|---|
| Triage can run on **Gemini** (free key) or a **local model through Ollama** (no key, nothing leaves the machine). Output is **schema-validated JSON** (zod). Anything that breaks the schema is rejected. | Never trust free text from a model in a safety workflow. |
| **Offline rule-based triage** is the fallback on any error or when no key is set. | Help must never be blocked by an AI outage. The urgency only changes the *order* of the list. |
| The prompt treats the citizen message as data, and the model cannot change routing. | Limits prompt-injection damage. |
| Volunteers always see the **original message** next to the AI summary. | The AI assists a human decision. |
| **Measured with labelled data** (`npm run eval`). | Claims should come with numbers. |

### Evaluation of the offline rules (the fallback, no AI)

70 hand-written messages in English, Hindi, Marathi and romanised Hindi/Marathi, in `eval/`. I wrote the rules while looking at the **dev** set (40), then froze them and scored a **holdout** set (30) written afterwards.

| | dev (40) | holdout (30) |
|---|---|---|
| Disaster type correct | 97.5% | 93.3% |
| Urgency exact | 85.0% | 66.7% |
| Urgency within one level | 100% | 93.3% |
| Critical cases flagged high or critical | 100% | 84.6% |
| Language correct | 97.5% | 100% |

**What this means:** keyword rules are a safety net, not a smart triager. The holdout drop shows the dev numbers are optimistic. Two real critical cases (e.g. "a man is stuck under the wall") scored only "medium" on the holdout. That is exactly why urgency never gates routing and why a model-based path exists. The sets were written by one person and are small, so treat these as a regression check, not a benchmark.

### Evaluation of the safety-assistant retrieval

16 questions I wrote (`eval/assistant.json`), each with the note(s) that should be found. `npm run eval:assistant`: the right note is in the top 3 for **16 of 16** and ranked first for 13 of 16 (81%). The notes and the questions have the same author and the set is small, so this shows retrieval works on plain wording, not that it handles any question. The notes are written in plain words from widely taught practice, are **not** an official publication, and need review by a trained responder before real use.

**Embedding search, measured on the author's Mac with `nomic-embed-text` (Ollama):** top-1 rises from 81% (13/16) to 94% (15/16); top-3 stays 100%. That is a difference of two questions on a small set written by the same person who wrote the notes, so treat it as a sign, not proof. Reproduce: `ollama pull nomic-embed-text`, then `OLLAMA_EMBED_MODEL=nomic-embed-text npm run eval:assistant -- --embed`. The similarity cut-off (`EMBED_MIN_SIMILARITY`, default 0.6) was not tuned. Also: the Gemini and Ollama paths are tested only with a mocked network (I had no key and no model in the build environment). Next step: run the same labelled sets against a real model and compare:

```bash
# local, free, no key: install Ollama from https://ollama.com first
ollama pull qwen2.5:3b
OLLAMA_MODEL=qwen2.5:3b npm run eval -- --ai
# or Gemini
GEMINI_API_KEY=your-key npm run eval -- --ai
```

## How it was built, step by step

Each step is one merged pull request with its own tests.

| Step | What was added | PR |
|---|---|---|
| 1 | Backend: citizen request API, nearest-unit routing, AI triage with offline fallback, live updates (SSE), tests, CI | #1 |
| 2 | The interface: help form with voice and location, tracking page, volunteer dashboard, maps, README | #2 |
| 3 | Similar-report warnings and the first safety assistant (keyword search over curated notes) | #3 |
| 4 | Docker image, health check, deploy guide, CI builds the image | #4 |
| 5 | Volunteer login and database tables for users and sessions (hashed passwords, per-unit access) | #5 |
| 6 | `/live` page (weather, earthquakes, disaster alerts for India), local-model option (Ollama), error pages | #6 |
| 7 | Fixes for browser-extension warnings on the page | #7, #9 |
| 8 | Fix for a duplicate message in the chat | #8 |
| 9 | Safety assistant upgrade: keyword plus meaning (embedding) search, own notes folder; measured 81% to 94% first-answer accuracy on 16 questions | #10, #12 |
| 10 | Fly.io config and deploy guide | #11 |

To try the whole flow yourself, follow "Run it" below, then: sign in as `demo-mum-andheri`, open `/help` in a second tab, press "Use my location" (or tap the map near Mumbai), send the example message, and watch it arrive, get accepted and get a reply.

## Run it

Needs Node 22.5 or newer (uses the built-in `node:sqlite`).

```bash
npm install
npm run dev          # http://localhost:3000
```

Everything works with no keys. Optional:

```bash
cp .env.example .env.local   # then add a free GEMINI_API_KEY from https://aistudio.google.com/apikey
```

Volunteer accounts (there is no public sign-up):

```bash
npm run seed:demo        # one demo account per unit; prints a random password once
VOLUNTEER_PASSWORD='a long password' npm run create-volunteer -- u-pune asha
```

On a host without a shell set `BOOTSTRAP_VOLUNTEERS` (see `.env.example`).

Try it: sign in as a demo volunteer (for example `demo-mum-andheri`) in one tab and `/help` in another, send a request near Mumbai (tap the map around 19.11 N, 72.87 E) and watch it appear live.

```bash
npm test        # 63 tests (routing, login and unit scoping, similar reports, status flow, triage, assistant, mocked Gemini, SQL safety)
npm run eval    # triage scores on the labelled sets
npm run eval:assistant   # retrieval hit rate for the safety assistant
npm run lint && npm run typecheck && npm run build
```

Deploying: see [DEPLOY.md](DEPLOY.md) (Docker image, health check, hosting notes).

## Stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · SQLite (`node:sqlite`) · Zod · Leaflet and OpenStreetMap · Server-Sent Events for live updates · Gemini API (optional) · Vitest · GitHub Actions CI.

## How it is put together

```
src/lib/triage/   rules.ts (offline), gemini.ts (AI), index.ts (AI with fallback), evaluate.ts
src/lib/assistant/ curated notes, BM25 + embedding hybrid search, grounded answers
src/lib/service.ts  routing, similar-report flagging, status flow, chat, donations (all SQL is parameterised)
src/lib/events.ts   in-process pub/sub behind /api/events (SSE)
src/app/            pages: / /help /track/[id] /volunteer /volunteer/[unit] /donate
eval/               labelled messages for the triage evaluation
```

I also drove the built app in a real browser (citizen and volunteer in two tabs): send, live arrival, accept, chat both ways and resolve all showed up live on both sides.

## Known limits (honest list)

- **Login is basic.** Volunteer accounts are created by the owner, with no password reset, no 2FA and no email. Each account sees only its own unit. Citizens have no account: the private tracking link is their only secret, so anyone with the link can read that chat.
- Live events and rate limiting live in one server process. To scale out, use Redis or similar. SQLite is a single file: use Postgres for production.
- No push notifications to a closed browser. Dashboards use a live stream, browser notifications while the tab is open, and the installable web manifest.
- Units are fictional; real NSS/NCC data would need their agreement.
- The offline triage is weaker than the numbers above suggest on new wording (see evaluation).
- Map tiles load from OpenStreetMap in the browser. Please respect their [tile usage policy](https://operations.osmfoundation.org/policies/tiles/) if you deploy publicly.

## What changed from the 2023 version

| 2023 | 2.0 |
|---|---|
| PHP + Bootstrap, 3 pages, MySQL | Next.js + TypeScript + SQLite |
| SMS via a paid service (token was hard-coded) | Live in-app alerts and chat, no secrets in code |
| Stock photos, news cards | Maps, status tracking, no photos |
| No triage | AI triage with offline fallback and measured accuracy |
| Android app (separate) | Installable web app for volunteers |
