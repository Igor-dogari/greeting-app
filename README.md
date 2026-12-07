# Greetings — Angular frontend

A real-time greetings web app built with **Angular 22** on the **Vite+** toolchain.
It talks to the companion NestJS backend (`~/Projects/greeting-api`) for greetings and
live stats over Socket.IO, and falls back gracefully to local logic when the API is offline.

## Features

- 👋 Time-of-day greetings (morning / afternoon / evening)
- 🌍 Five languages: English, Română, Русский, Français, Español — the language table is served by the backend (`GET /languages`), not hardcoded in the frontend
- 📡 Live ticker — total greetings served plus the 5 most recent, pushed over WebSockets
- 💬 Group chatbox — chat with four mocked users (Aria 🦊, Bruno 🐻, Chichi 🐸, Dmitri 🤖) over Socket.IO, with typing indicators and SQLite-persisted history
- 🟢 API status indicator; offline fallback to client-side greeting logic

## Requirements

- Node.js ≥ 26 (installed at `~/.local/node`)

## Getting started

```bash
npm install        # once
npm start          # dev server → http://localhost:4200
```

Start the backend (`cd ~/Projects/greeting-api && npm run start:dev`) to enable the
API status line, the live ticker, and server-served greetings. The frontend works
without it, using local greeting logic.

## Scripts

| Command            | What it does                                                            |
| ------------------ | ----------------------------------------------------------------------- |
| `npm start`        | Dev server with hot reload on http://localhost:4200                     |
| `npm run build`    | Production build                                                        |
| `npm test`         | Unit tests (`vp test run`, happy-dom environment)                       |
| `npm run test:e2e` | Playwright end-to-end tests (system Chrome; needs both servers running) |

## Architecture

- `src/app/app.ts` — standalone, zoneless component; all state via signals
  (`lang`, `name`, `serverGreeting`, `liveStats`), derived values via `computed`
- `src/app/app.html` / `app.css` — template and glassmorphism styling
- `src/app/chat-box.ts` + `src/app/chat.service.ts` — floating group chatbox;
  messages arrive over Socket.IO (`chat:message`, `chat:typing`), history seeded
  from `GET /chat/messages`. The service is the signal store: open/closed state,
  messages, typing indicators, and a `lastMessage` computed that drives the
  collapsed-dock preview
- `e2e/greeting.spec.ts` — Playwright spec covering the API health check,
  name input, language switching, and the WebSocket live ticker
- `e2e/chat.spec.ts` — Playwright spec covering the chatbox: open panel, send a
  message, mocked-user replies, and persistence across reload
- Vite+ provides the dev server, Oxfmt formatting (enforced by a pre-commit
  git hook via `vp check --fix`), and the test runner
