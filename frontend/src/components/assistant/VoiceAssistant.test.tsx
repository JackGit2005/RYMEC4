import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { vi } from 'vitest'
import { AppRoutes, Providers } from '@/App'
import i18n from '@/i18n'
import { api } from '@/lib/api'
import en from '@/locales/en.json'
import hi from '@/locales/hi.json'
import kn from '@/locales/kn.json'
import mr from '@/locales/mr.json'
import te from '@/locales/te.json'
import ta from '@/locales/ta.json'
import ml from '@/locales/ml.json'
import hubCropsFx from '@/test/fixtures/hub_crops.json'
import hubRegionsFx from '@/test/fixtures/hub_regions.json'
import type { ChatResponse, CropList, Region } from '@/types/market'
import { DATA_TOOLS, NAV_TOOLS, resolvePage, useAssistantTools } from './useAssistantTools'

// The ElevenLabs SDK needs a real browser, microphone and network, so it is replaced by a controllable fake.
const conv = vi.hoisted(() => ({
  status: 'disconnected' as string,
  isSpeaking: false,
  isMuted: false,
  startSession: vi.fn(),
  endSession: vi.fn(),
  setMuted: vi.fn(),
  sendUserMessage: vi.fn(),
  sendContextualUpdate: vi.fn(),
  getInputVolume: vi.fn(() => 0),
  changeInputDevice: vi.fn(async () => {}),
}))
vi.mock('@elevenlabs/react', () => ({
  ConversationProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
  useConversation: () => conv,
}))

const healthy = {
  status: 'ok' as const,
  service: 'agri-intelligence-api',
  version: '0.2.0',
  environment: 'test',
  timestamp: new Date().toISOString(),
  uptime_seconds: 5,
  dependencies: [],
}
const never = <T,>() => new Promise<T>(() => {})
const LOCALES = { en, hi, kn, mr, te, ta, ml }

function renderAt(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Providers>
        <AppRoutes />
      </Providers>
    </MemoryRouter>,
  )
}

function setMic(impl: () => Promise<MediaStream>) {
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: vi.fn(impl) } })
}

beforeEach(async () => {
  Object.assign(conv, { status: 'disconnected', isSpeaking: false, isMuted: false })
  Object.values(conv).forEach((v) => typeof v === 'function' && (v as ReturnType<typeof vi.fn>).mockReset())
  vi.spyOn(api, 'health').mockResolvedValue(healthy)
  vi.spyOn(api, 'crops').mockResolvedValue(hubCropsFx as unknown as CropList)
  vi.spyOn(api, 'regions').mockResolvedValue(hubRegionsFx as unknown as { regions: Region[] })
  vi.spyOn(api, 'overview').mockResolvedValue({ has_data: false, records_total: 0 })
  for (const k of ['marketSignals', 'marketPrices', 'marketForecast', 'sources', 'syncRuns', 'signalRules', 'marketHistory'] as const)
    vi.spyOn(api, k).mockImplementation(never)
  vi.spyOn(api, 'voiceConfig').mockResolvedValue({ voice_configured: true, mode: 'public', connection_type: 'webrtc', languages: [] })
  await i18n.changeLanguage('en')
})
afterEach(() => vi.restoreAllMocks())

async function openPanel() {
  fireEvent.click(await screen.findByRole('button', { name: en.voiceAssistant.open }))
  return screen.findByRole('dialog', { name: en.voiceAssistant.title })
}

describe('AgriSense voice assistant panel', () => {
  it('has a floating button on every page that opens the panel with status, controls and greeting', async () => {
    renderAt('/best-market')
    await openPanel()
    expect(screen.getByTestId('voice-status')).toHaveTextContent(en.voiceAssistant.status.idle)
    expect(screen.getByText(en.voiceAssistant.greeting)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: new RegExp(en.voiceAssistant.start) })).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: en.voiceAssistant.language })).toHaveValue('en')
    expect(screen.getByLabelText(en.voiceAssistant.inputLabel)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: en.voiceAssistant.clear })).toBeInTheDocument()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it.each(Object.keys(LOCALES) as (keyof typeof LOCALES)[])('greets in %s and has every string translated', async (lng) => {
    await i18n.changeLanguage(lng)
    renderAt('/')
    fireEvent.click(await screen.findByRole('button', { name: LOCALES[lng].voiceAssistant.open }))
    expect(await screen.findByText(LOCALES[lng].voiceAssistant.greeting)).toBeInTheDocument()
    const flat = (o: object): string[] => Object.values(o).flatMap((v) => (typeof v === 'string' ? [v] : flat(v)))
    expect(flat(LOCALES[lng].voiceAssistant).length).toBe(flat(en.voiceAssistant).length)
  })

  it('starts a voice session with a server token, the chosen language and page context', async () => {
    setMic(async () => ({ getTracks: () => [{ stop: vi.fn() }] }) as unknown as MediaStream)
    const session = vi.spyOn(api, 'voiceSession').mockResolvedValue({ mode: 'token', conversation_token: 'tok-1', connection_type: 'webrtc' })
    renderAt('/mandi-prices')
    await openPanel()
    fireEvent.change(screen.getByRole('combobox', { name: en.voiceAssistant.language }), { target: { value: 'kn' } })
    fireEvent.click(screen.getByRole('button', { name: new RegExp(en.voiceAssistant.start) }))
    await waitFor(() => expect(conv.startSession).toHaveBeenCalled())
    expect(session).toHaveBeenCalledOnce()
    const opts = conv.startSession.mock.calls[0][0]
    expect(opts.conversationToken).toBe('tok-1')
    expect(opts.connectionType).toBe('webrtc')
    // The greeting comes from the agent's language preset; overriding first_message is refused by ElevenLabs.
    expect(opts.overrides.agent).toEqual({ language: 'kn' })
    expect(opts.dynamicVariables).toMatchObject({ current_page: 'mandiPrices', language: 'kn' })
    expect(Object.keys(opts.clientTools).sort()).toEqual([...DATA_TOOLS, ...NAV_TOOLS].sort())
    // No API key or secret ever passes through the browser.
    expect(JSON.stringify(opts)).not.toMatch(/xi-api-key|sk_/i)
  })

  it('connects to the public agent by its ID when the server has no ElevenLabs key', async () => {
    setMic(async () => ({ getTracks: () => [{ stop: vi.fn() }] }) as unknown as MediaStream)
    vi.spyOn(api, 'voiceSession').mockResolvedValue({ mode: 'public', agent_id: 'agent_public1', connection_type: 'websocket' })
    renderAt('/')
    await openPanel()
    fireEvent.click(screen.getByRole('button', { name: new RegExp(en.voiceAssistant.start) }))
    await waitFor(() => expect(conv.startSession).toHaveBeenCalled())
    const opts = conv.startSession.mock.calls[0][0]
    expect(opts.agentId).toBe('agent_public1')
    expect(opts.conversationToken).toBeUndefined()
    // WebSocket: the browser streams the microphone itself.
    expect(opts.connectionType).toBe('websocket')
  })

  it('explains a blocked microphone and does not start a session', async () => {
    setMic(() => Promise.reject(new DOMException('denied', 'NotAllowedError')))
    const session = vi.spyOn(api, 'voiceSession')
    renderAt('/')
    await openPanel()
    fireEvent.click(screen.getByRole('button', { name: new RegExp(en.voiceAssistant.start) }))
    expect(await screen.findByText(en.voiceAssistant.mic.denied)).toBeInTheDocument()
    expect(session).not.toHaveBeenCalled()
    expect(conv.startSession).not.toHaveBeenCalled()
  })

  it('shows the server message when the voice service is unavailable', async () => {
    setMic(async () => ({ getTracks: () => [] }) as unknown as MediaStream)
    const { AxiosError } = await import('axios')
    const err = new AxiosError('fail', 'ERR', undefined, undefined, {
      status: 503,
      data: { error: { code: 'voice_agent_not_found', message: 'The voice agent was not found.' } },
    } as never)
    vi.spyOn(api, 'voiceSession').mockRejectedValue(err)
    renderAt('/')
    await openPanel()
    fireEvent.click(screen.getByRole('button', { name: new RegExp(en.voiceAssistant.start) }))
    expect(await screen.findByText('The voice agent was not found.')).toBeInTheDocument()
    expect(conv.startSession).not.toHaveBeenCalled()
  })

  it('falls back to typed answers from stored records when voice is not set up', async () => {
    vi.mocked(api.voiceConfig).mockResolvedValue({ voice_configured: false, mode: 'off', connection_type: 'webrtc', languages: [] })
    const reply: ChatResponse = {
      lang: 'en',
      intent: 'price',
      kind: 'text',
      data: {},
      sources: [],
      disclaimer: null,
      context: {},
      text: 'Tomato in Kolar: 1,600 per quintal on 12 Dec.',
      ai: { configured: false, used: false, provider: 'none', error: null },
    }
    const chat = vi.spyOn(api, 'chat').mockResolvedValue(reply)
    renderAt('/')
    await openPanel()
    expect(await screen.findByText(en.voiceAssistant.notConfigured)).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText(en.voiceAssistant.inputLabel), { target: { value: 'tomato price' } })
    fireEvent.click(screen.getByRole('button', { name: en.voiceAssistant.send }))
    expect(await screen.findByText(reply.text!)).toBeInTheDocument()
    expect(chat).toHaveBeenCalledWith(expect.objectContaining({ message: 'tomato price', language: 'en' }))
  })

  it('shows listening/speaking state, lets the farmer mute and end, and sends typed text into the call', async () => {
    Object.assign(conv, { status: 'connected', isSpeaking: true })
    renderAt('/')
    await openPanel()
    expect(screen.getByTestId('voice-status')).toHaveTextContent(en.voiceAssistant.status.speaking)
    fireEvent.click(screen.getByRole('button', { name: en.voiceAssistant.mute }))
    expect(conv.setMuted).toHaveBeenCalledWith(true)
    fireEvent.change(screen.getByLabelText(en.voiceAssistant.inputLabel), { target: { value: 'onion forecast' } })
    fireEvent.click(screen.getByRole('button', { name: en.voiceAssistant.send }))
    expect(conv.sendUserMessage).toHaveBeenCalledWith('onion forecast')
    expect(conv.sendContextualUpdate).toHaveBeenCalledWith(expect.stringContaining('Page: home'))
    fireEvent.click(screen.getByRole('button', { name: new RegExp(en.voiceAssistant.end) }))
    expect(conv.endSession).toHaveBeenCalled()
  })

  it('uses the chosen microphone and warns when no sound reaches the call', async () => {
    const getUserMedia = vi.fn(async () => ({ getTracks: () => [{ stop: vi.fn() }] }) as unknown as MediaStream)
    const enumerateDevices = vi.fn(async () => [
      { kind: 'audioinput', deviceId: 'default', label: 'Default' },
      { kind: 'audioinput', deviceId: 'mic-laptop', label: 'Laptop microphone' },
      { kind: 'audioinput', deviceId: 'mic-headset', label: 'Headset' },
    ])
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia, enumerateDevices } })
    vi.spyOn(api, 'voiceSession').mockResolvedValue({ mode: 'public', agent_id: 'agent_public1', connection_type: 'webrtc' })
    const view = renderAt('/')
    await openPanel()
    fireEvent.click(screen.getByRole('button', { name: new RegExp(en.voiceAssistant.start) }))
    await waitFor(() => expect(conv.startSession).toHaveBeenCalledTimes(1))
    const picker = (await screen.findByRole('combobox', { name: en.voiceAssistant.micChoose })) as HTMLSelectElement
    fireEvent.change(picker, { target: { value: 'mic-headset' } })
    expect(window.localStorage.getItem('agri-intelligence.microphone')).toBe('mic-headset')

    // Next call opens the chosen microphone.
    fireEvent.click(screen.getByRole('button', { name: new RegExp(en.voiceAssistant.start) }))
    await waitFor(() => expect(conv.startSession).toHaveBeenCalledTimes(2))
    expect(conv.startSession.mock.calls[1][0].inputDeviceId).toBe('mic-headset')
    expect(getUserMedia).toHaveBeenLastCalledWith({ audio: { deviceId: { exact: 'mic-headset' } } })

    // In a call with a silent microphone, the farmer is told after a few seconds.
    vi.useFakeTimers()
    Object.assign(conv, { status: 'connected' })
    view.rerender(
      <MemoryRouter initialEntries={['/']}>
        <Providers>
          <AppRoutes />
        </Providers>
      </MemoryRouter>,
    )
    await act(async () => {
      vi.advanceTimersByTime(9000)
    })
    vi.useRealTimers()
    expect(screen.getByText(en.voiceAssistant.mic.silent)).toBeInTheDocument()
    fireEvent.change(screen.getByRole('combobox', { name: en.voiceAssistant.micChoose }), { target: { value: 'mic-laptop' } })
    expect(conv.changeInputDevice).toHaveBeenCalledWith({ inputDeviceId: 'mic-laptop' })
  })
})

describe('assistant client tools', () => {
  function useHarness() {
    const tools = useAssistantTools('en')
    const loc = useLocation()
    return { tools, loc }
  }
  const wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={['/']}>
      <Providers>
        <>{children}</>
      </Providers>
    </MemoryRouter>
  )

  it('resolves only the app’s own pages', () => {
    expect(resolvePage('pricePrediction')).toBe('pricePrediction')
    expect(resolvePage('/best-market')).toBe('bestMarket')
    expect(resolvePage('the forecast page')).toBe('pricePrediction')
    expect(resolvePage('https://evil.example')).toBeNull()
    expect(resolvePage('javascript:alert(1)')).toBeNull()
  })

  it('navigates and confirms only after the route changed', async () => {
    const { result } = renderHook(useHarness, { wrapper })
    await waitFor(() => expect(api.crops).toHaveBeenCalled())
    let out = ''
    out = await result.current.tools.navigate_to_page({ page: 'marketMap' })
    expect(JSON.parse(out)).toMatchObject({ ok: true, page: '/market-map' })
    expect(result.current.loc.pathname).toBe('/market-map')
    out = await result.current.tools.navigate_to_page({ page: 'http://example.com' })
    expect(JSON.parse(out).ok).toBe(false)
  })

  it('selects a crop by its name in any language and rejects unknown crops', async () => {
    vi.spyOn(api, 'assistantTool').mockResolvedValue({ ok: false, code: 'unknown_crop' })
    const { result } = renderHook(useHarness, { wrapper })
    await waitFor(() => expect(result.current.tools).toBeTruthy())
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0))
    })
    let out = ''
    out = await result.current.tools.select_crop({ crop: 'टमाटर' })
    expect(JSON.parse(out)).toMatchObject({ ok: true })
    expect(result.current.loc.pathname).toBe('/mandi-prices')
    expect(result.current.loc.search).toBe('?crop=tomato')
    out = await result.current.tools.select_crop({ crop: 'unobtainium' })
    expect(JSON.parse(out)).toMatchObject({ ok: false, code: 'unknown_crop' })
  })

  it('passes data tool calls to the read-only backend and reports server errors safely', async () => {
    const spy = vi.spyOn(api, 'assistantTool').mockResolvedValueOnce({ ok: true, rows: [] }).mockRejectedValueOnce(new Error('Network Error'))
    const { result } = renderHook(useHarness, { wrapper })
    let out = ''
    await act(async () => {
      out = await result.current.tools.get_market_prices({ crop: 'onion', state: 'Karnataka' })
    })
    expect(spy).toHaveBeenCalledWith('get_market_prices', { crop: 'onion', state: 'Karnataka', lang: 'en' })
    expect(JSON.parse(out)).toEqual({ ok: true, rows: [] })
    await act(async () => {
      out = await result.current.tools.get_supply_demand({ crop: 'onion' })
    })
    expect(JSON.parse(out).ok).toBe(false)
    expect(out).not.toMatch(/stack|at .*\.ts/)
  })
})
