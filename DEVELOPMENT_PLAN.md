# Development plan: grouped sidebar and AgriSense Voice Assistant

## Starting point (inspected)

* React 19 + Vite + Tailwind 4 + i18next (7 languages) frontend, FastAPI + SQLAlchemy backend.
* Flat sidebar with 12+ pages; an existing typed chatbot (`/assistant/chat`, optional Claude provider).
* No ElevenLabs code in the repository and no agent in the connected ElevenLabs account.

## Phases

| # | Phase | Approach |
|---|---|---|
| 1 | Inspect, plan | This file, `PROGRESS.md`, `docs/VOICE_ASSISTANT.md` |
| 2 | Sidebar | Groups (Main, My farming, Reports & information, Settings) in `config/navigation.ts`; collapse with tooltips, active highlight, mobile drawer, keyboard and translated labels; new Help page |
| 3 | Voice panel | `components/assistant/VoiceAssistant.tsx` with `@elevenlabs/react`, WebRTC conversation token from the backend, text fallback through the old chatbot |
| 4 | Languages | Overrides for the agent language and greeting; language presets on the agent |
| 5 | Knowledge | 15 Markdown guides in `docs/assistant-knowledge/`, facts checked against the code |
| 6 | Data tools | `services/assistant/tools.py` + `POST /assistant/tools/{name}` (read-only, validated) |
| 7 | Navigation tools | `useAssistantTools.ts`, fixed list of pages, confirms the route changed |
| 8 | System prompt | `docs/assistant-knowledge/AGrisense-agent-system-prompt.md` |
| 9 | ElevenLabs setup | One agent, 17 client tools, 15 KB documents with RAG, Claude as LLM |
| 10 | Security | Key only on the backend, short-lived token, validation, rate limits, no writes |
| 11 | UX / accessibility | Large buttons, status with `role=status`, live transcript, Escape, focus return |
| 12 | Tests | pytest and vitest including failure cases |
| 13 | Docs | README, this plan, progress, voice guide |

## Decisions

* **Client tools for everything:** ElevenLabs cannot call a backend on `localhost`; client tools run in
  the browser and call our own API, so the same code works locally and when deployed.
* **Conversation token (WebRTC)** instead of a public agent, so the key stays on the server.
* **Claude Sonnet 5.5 via ElevenLabs** as the agent LLM (supported by ElevenLabs; no extra paid service).
