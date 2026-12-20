# Jarvis

[![CI](https://github.com/verkstaddev/Agent/actions/workflows/ci.yml/badge.svg)](https://github.com/verkstaddev/Agent/actions/workflows/ci.yml)

A personal AI business co-pilot: a Jarvis-style iPhone app that talks to a multi-agent
orchestrator backend. Ask it for anything and it delegates to the right specialist
agent (Marketing Manager, Social Media Manager, Financial Manager, COO, ...), spins up
brand new agent roles on demand, tracks every task, and gives you consolidated
progress reports.

> **Status: early scaffold.** This is Phase 1 of the roadmap below — a fully working
> orchestrator + mobile client with mock-mode reasoning (no API key required) and one
> real agent-routing pipeline. It is not yet connected to real business systems
> (accounting, ad platforms, brokerages, etc.) — see [Roadmap](#roadmap) and
> [Safety & approvals](#safety--approvals).

## Repository layout

```
backend/   Node.js + TypeScript orchestrator service (agents, task queue, REST + WebSocket API)
mobile/    Expo (React Native) iPhone app — chat, agents dashboard, reports, settings
```

## Architecture

```
┌─────────────────┐        HTTPS / WebSocket        ┌──────────────────────────┐
│   iPhone app     │ ───────────────────────────────▶ │   Orchestrator backend   │
│  (Expo/React     │ ◀─────────────────────────────── │  (Express + WS server)  │
│   Native)         │                                  │                          │
└─────────────────┘                                  │  ┌────────────────────┐  │
                                                       │  │   CEO Agent        │  │
                                                       │  │  (routes requests) │  │
                                                       │  └─────────┬──────────┘  │
                                                       │            │             │
                                                       │  ┌─────────▼──────────┐  │
                                                       │  │  Specialist agents │  │
                                                       │  │  COO · Financial   │  │
                                                       │  │  Marketing ·       │  │
                                                       │  │  Social Media ·    │  │
                                                       │  │  + any custom role │  │
                                                       │  └─────────┬──────────┘  │
                                                       │            │             │
                                                       │  ┌─────────▼──────────┐  │
                                                       │  │  Task queue + log  │  │
                                                       │  │  Report generator  │  │
                                                       │  └────────────────────┘  │
                                                       └──────────────────────────┘
```

- **CEO Agent** — every chat message is first triaged by the CEO agent, which decides
  which specialist should own it (LLM-based routing when `OPENAI_API_KEY` is set,
  keyword-based routing otherwise) and opens a task.
- **Specialist agents** — each is a persona (system prompt) + a set of keywords +
  an `requiresApprovalByDefault` flag. Built-ins: CEO, COO, Financial Manager,
  Marketing Manager, Social Media Manager.
- **Custom agents** — `POST /api/agents` creates a brand new agent role at runtime
  (e.g. "Head of Partnerships"), which the CEO can then route to. This is how you
  "create new agents that will do the needed task" from the app's Agents tab.
- **Task queue** — every delegated request becomes a `TaskRecord` with a status
  (`pending → in_progress → completed/failed`, or `needs_approval` for sensitive
  actions). The mobile app polls + subscribes over WebSocket for live updates.
- **Reports** — `POST /api/reports/generate` aggregates task activity per agent into
  a `ReportRecord` (completed/pending/failed counts + a plain-English summary), which
  is what powers "give me a full progress report".

## Backend

```bash
cd backend
cp .env.example .env   # optional: add OPENAI_API_KEY for real reasoning
npm install
npm run dev             # http://localhost:4000
```

Without `OPENAI_API_KEY` set, the backend runs in **mock mode**: routing falls back to
keyword matching and agents return clearly-labeled canned responses. This means the
whole app (API + mobile client) is runnable and demo-able with zero credentials.
Set `OPENAI_API_KEY` in `backend/.env` to enable
real LLM-based reasoning and routing.

Useful scripts:

```bash
npm run dev     # start with hot reload (tsx watch)
npm run build   # compile to dist/
npm start        # run compiled build
npm test         # run unit tests (node:test via tsx)
npm run lint     # type-check only
```

### Data storage

The scaffold persists agents/tasks/messages/reports as JSON files under
`backend/data/` (gitignored) so there's zero setup friction and no native build
dependencies. Swap `backend/src/db/jsonStore.ts` for a real database (Postgres,
SQLite, etc.) once the schema stabilizes — the `agentsStore`/`tasksStore`/etc.
repositories in `backend/src/db/repository.ts` are the only call sites to change.

### Key API endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Liveness + whether mock mode is on |
| `POST` | `/api/chat` | Send a message to Jarvis; routes to an agent and opens a task |
| `GET` | `/api/chat` | Conversation history |
| `GET` | `/api/agents` | List all agents (built-in + custom) |
| `POST` | `/api/agents` | Spawn a new custom agent (name, title, description, systemPrompt) |
| `GET` | `/api/agents/:id` | Agent detail + its tasks |
| `POST` | `/api/agents/:id/tasks/:taskId/approve` | Approve a task held for human sign-off |
| `GET` | `/api/tasks` | List tasks (optionally filter by `?status=`) |
| `GET` | `/api/reports` | List generated progress reports |
| `POST` | `/api/reports/generate` | Generate a fresh progress report |

Real-time task/agent/message updates are also pushed over a WebSocket at `/ws`.

## Mobile app (iPhone)

Built with [Expo](https://expo.dev) so you can run it on a real iPhone via
Expo Go without a Mac, or build a standalone app later with EAS.

```bash
cd mobile
npm install
npm start   # opens Expo dev tools; scan the QR code with Expo Go on your iPhone
```

On first launch, go to the **Settings** tab and point it at your backend:

- Simulator: `http://localhost:4000` works.
- **Physical iPhone**: you must use your computer's LAN IP, e.g.
  `http://192.168.1.23:4000` (iPhone and computer must be on the same Wi-Fi), or
  deploy the backend somewhere internet-reachable.

Screens:

- **Jarvis** — chat with the CEO delegator; see which agent picked up each request.
- **Agents** — live roster with status (idle/working/offline); "+ New Agent" spins up
  a custom role (e.g. Marketing Manager already exists, but you could add "PR
  Manager", "Head of Sales", etc.) right from your phone.
- **Reports** — pending approvals surface at the top; generate and browse progress
  reports summarizing task activity per agent.
- **Settings** — configure and test the backend connection.

## Safety & approvals

Some agents (Financial Manager, Social Media Manager) default their tasks to
`needs_approval`: the agent drafts its recommendation/plan but nothing is treated as
"done" until you explicitly approve it from the **Reports** tab. This is a deliberate
guardrail for anything involving money, trading, contracts, or public-facing
communication — the scaffold does not execute trades, payments, or publish posts on
its own, and any future integration with a brokerage, bank, or social platform API
should keep this human-in-the-loop gate in front of every side-effecting action.

## Configuring secrets

Don't commit real API keys. Locally, use `backend/.env` (gitignored). In CI or
deployments, set secrets such as `OPENAI_API_KEY` as environment variables through
your hosting or CI secret store.

## Roadmap

This scaffold is deliberately narrow so it's genuinely runnable end-to-end. Suggested
next phases:

1. **Phase 1 (this scaffold)** — orchestrator + CEO delegator + 4 specialist agents +
   custom agent creation + task queue + progress reports + iPhone chat/dashboard UI.
2. **Phase 2** — push notifications (Expo Notifications/APNs) when tasks complete or
   need approval; richer per-agent detail screens; persistent multi-conversation chat.
3. **Phase 3** — real tool integrations behind each agent (e.g. Marketing → ad
   platform APIs, Financial → accounting/banking APIs via Plaid, Social → Meta/X
   APIs), each still gated by the approval flow above.
4. **Phase 4** — the CEO agent composing multi-agent plans (fan-out to several
   specialists for one request) and cross-agent progress rollups.
5. **Phase 5** — trading/brokerage integration. This carries real regulatory and
   financial risk; treat as its own workstream with explicit paper-trading mode,
   audit logging, and mandatory human approval before any live order.

## Tests and CI

```bash
cd backend
npm ci
npm run lint    # tsc --noEmit
npm test        # tsx --test
npm run build
```

The backend runs in mock mode without any API key. CI runs type-check, tests and the
TypeScript build on every push and pull request.

## License

MIT © 2026 Auzzy. See [LICENSE](LICENSE).
