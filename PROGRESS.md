# Progress

| Phase | Status | Notes |
|---|---|---|
| 1 Plan | Done | `DEVELOPMENT_PLAN.md` |
| 2 Sidebar | Done | 4 groups, collapse + tooltips, mobile drawer, keyboard, 7 languages, Help page; tests in `App.test.tsx` |
| 3 Voice panel | Done | Floating button on every page, start/end, mute, clear, transcript, typed input, language select |
| 4 Languages | Configured | Greeting and UI in 7 languages; agent language presets set. **Live speech not tested** |
| 5 Knowledge | Done | 15 guides in `docs/assistant-knowledge/` |
| 6 Data tools | Done | 8 read-only tools, `backend/tests/test_voice.py` |
| 7 Navigation tools | Done | 9 tools, tested in `VoiceAssistant.test.tsx` |
| 8 System prompt | Done | Uploaded to the agent |
| 9 ElevenLabs | Done | Agent `agent_9701m9p1k2n3ek1942dwszt6zng6`, 17 tools, 15 KB docs, RAG, Claude Sonnet 5.5 |
| 10 Security | Done | See `docs/VOICE_ASSISTANT.md` |
| 11 UX | Done | |
| 12 Tests | Done | Backend pytest all pass; frontend vitest 83 pass |
| 13 Docs | Done | README section, voice guide |

## Remaining (needs you)

1. Pull and restart. Voice works without a key (public agent); add the domain allowlist before publishing.
2. Make a test call in each of the 7 languages; optionally pick a voice per language in the dashboard.
3. Re-upload a knowledge file in the dashboard whenever you edit it.
