# AgriSense Voice Assistant

A floating voice and text assistant on every page (green microphone button, bottom right). It uses the
official **ElevenLabs Agents** platform through the **`@elevenlabs/react`** SDK. The older typed
chatbot (`/assistant/chat`) is kept: it answers typed questions when no voice call is running.

## How it works

```
Browser (VoiceAssistant.tsx)                     Backend (FastAPI)
 1. asks for microphone permission
 2. POST /api/v1/voice/session  ───────────────▶  no ELEVENLABS_API_KEY  → {mode: "public", agent_id}
                                                  with ELEVENLABS_API_KEY → {mode: "token", conversation_token}
                                                  (the key is used only here, to get a short-lived token)
 3. startSession({agentId + "websocket" | conversationToken + "webrtc", clientTools, dynamicVariables, overrides})
                                    ◀════════ voice call with the ElevenLabs agent ═══════▶
 4. agent calls a client tool
    • data tool  → POST /api/v1/assistant/tools/{name}  (validated, rate limited, read-only)
    • navigation → React Router + MarketContext in the browser (fixed list of pages)
```

The public agent uses a **WebSocket** call: the browser records the microphone itself and streams it to
ElevenLabs. On a Windows PC the WebRTC call played the agent's voice but delivered 0 seconds of
microphone audio (ElevenLabs log: `asr_usage.total_audio_input_seconds: 0`, user turns `user_turn_timeout`).
Token mode stays on WebRTC, because a conversation token works only with WebRTC.

* **Public mode (default, no key needed):** the AgriSense agent is public in ElevenLabs, so the
  browser connects with the agent ID alone. The agent ID is not a secret.
* **Token mode (optional):** turn on authentication for the agent in the ElevenLabs dashboard and put
  `ELEVENLABS_API_KEY` in `backend/.env`. The key never leaves the backend; the browser gets only a
  short-lived token.
* All 17 tools are ElevenLabs **client tools** so they can use the local backend (which ElevenLabs
  cannot reach on `localhost`) and move the farmer's screen.
* Current page, crop, state, district, mandi and language are sent as **dynamic variables** at the
  start and as contextual updates when they change.

## ElevenLabs agent (already created)

| Item | Value |
|---|---|
| Agent name | AgriSense Voice Assistant |
| Agent ID (not a secret) | `agent_9701m9p1k2n3ek1942dwszt6zng6` |
| LLM | Claude Sonnet 5.5 through ElevenLabs (`claude-sonnet-5-5`, reasoning effort low, temperature 0) |
| System prompt | `docs/assistant-knowledge/AGrisense-agent-system-prompt.md` (text after the `---` line) |
| Knowledge base | the 15 files in `docs/assistant-knowledge/` (except the system prompt), RAG on, multilingual embeddings |
| Tools | 17 client tools (below) |
| Client overrides allowed | agent language only (the greeting comes from each language preset) |
| Language presets | kn, hi, mr, te, ta, ml with the translated greeting from the website's locale files |
| Voice | ElevenLabs default voice (no language-specific voice chosen yet, see manual steps) |

No agent existed in the account before; only one was created.

### Tools

| Data (read-only, run on the backend) | Navigation (run in the browser) |
|---|---|
| `get_market_prices` | `navigate_to_page` |
| `get_price_forecast` | `select_crop` |
| `get_best_market` | `select_state` |
| `get_supply_demand` | `select_district` |
| `run_market_simulation` | `select_market` |
| `get_crop_information` | `set_date_range` |
| `get_website_help` | `open_help_section` |
| `get_available_locations` | `show_price_chart` |
| | `show_forecast` |

Every result is JSON with `ok: true|false`. Data results carry the report date and the data kind
(`observed` / `synthetic`), and forecasts carry the range and "not guaranteed". Navigation tools
answer `ok: true` only after the router really shows the page.

## Setup (code side, on your computer)

Nothing to configure: the backend uses the AgriSense agent ID by default
(`ELEVENLABS_AGENT_ID` in `backend/.env` overrides it; an empty value turns voice off).

1. Pull the latest code and run `start-windows.bat` (it installs the new `@elevenlabs/react` package).
2. Open the website, press the green microphone button, then **Start conversation** and allow the microphone.

`GET /api/v1/voice/config` shows `"mode": "public"`, `"token"` or `"off"`.

Voice minutes use your ElevenLabs credits (free plan: a monthly allowance). Because a public agent can
be used by anyone who knows its ID, add your website's domain under the agent's **Security →
allowlist** before publishing the site, or switch to token mode.

## Manual steps in the ElevenLabs dashboard (optional)

These cannot be done from the code:

1. **Test the agent** in the dashboard (Agents → AgriSense Voice Assistant → Test). Tool calls
   from the dashboard will fail because the tools are client tools; test them from the website.
2. **Voices per language (optional):** Agents → Voice → add a voice for each language preset
   (Kannada, Hindi, Marathi, Telugu, Tamil, Malayalam). Library voices marked *professional* may need
   a paid plan. Listen before saving.
3. **Security → allowlist** (recommended when deployed): add your website domain.
4. Check **Conversation → max duration** fits your credit budget.

## Keeping the knowledge base in sync

The knowledge base is a copy of the Markdown files in `docs/assistant-knowledge/`. When a page, a
threshold or a feature changes:

1. Edit the matching file in `docs/assistant-knowledge/`.
2. In the dashboard: Agents → Knowledge base → open the document with the same name → replace its
   text with the new file contents (or delete it, add the file again and attach it to the agent).
3. If the system prompt changed, paste the text after the `---` line into Agent → System prompt.
4. `backend/tests/test_voice.py` checks that `backend/app/data/website_pages.json` (used by the
   `get_website_help` tool) lists the same routes as the sidebar, so a new page fails the test until it
   is described.

## Security

* No key in the browser, ever. In token mode the key is only in `backend/.env`; the session endpoint
  is rate limited (6 per minute per client by default).
* Tool endpoint: fixed list of tool names, Pydantic validation (lengths, characters, ranges, date
  format, allowed languages), rate limited (60 per minute), read-only queries only. No SQL, no data
  changes, no deletes; simulations never write.
* Navigation tools accept only the website's own page names; URLs and scripts are rejected.
* Errors are returned as short messages with a code; no stack traces.
* Personal information is not sent: only page, crop, place and language names.
* Microphone permission is asked only after the farmer presses **Start talking**. Status, mute and
  **End** are always visible; closing the panel or pressing Escape keeps control with the farmer.

## Tested here, and not tested

Tested automatically (`pytest`, `vitest`): token request and its error cases (key wrong, agent not
found, quota, service down, network down), rate limits, every data tool on real stored data, parameter
validation, unknown tools, records unchanged after simulation, the panel controls, greeting in all 7
languages, the start flow and the overrides sent, microphone denied, typed fallback when voice is not
configured, navigation tools, regional crop names.

**Not tested yet:** a real voice call. This build environment cannot reach elevenlabs.io and has no
ElevenLabs key, so speech recognition and speech in Kannada, Hindi, Marathi, Telugu, Tamil and
Malayalam are configured but **not verified**. Please try a short call in each language after setup.
