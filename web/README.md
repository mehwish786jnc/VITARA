# Vitara Web

**Your Health. Your Rhythm.** — a local-first health companion with a **permanently-free, in-browser AI assistant**.

The assistant runs an open-weight LLM **directly in your browser** on your GPU using [WebLLM](https://github.com/mlc-ai/web-llm) (WebGPU). No cloud AI, no API keys, no per-message charges, no subscriptions. Your health data and conversations live in the browser (IndexedDB) and never leave your device.

## The cost guarantee

- ❌ No OpenAI / Claude / Gemini / Groq / OpenRouter or any paid inference API
- ❌ No API keys, no subscriptions, no per-message charges
- ✅ Inference runs on-device in the browser (WebGPU)
- ✅ Works offline once a model is cached
- ✅ Health data + conversations stay on-device (IndexedDB)
- ✅ Rule-based fallback assistant when WebGPU isn't available

The only cost is ordinary internet (one-time model download) and electricity. There is no AI usage bill.

## Run it

```bash
cd web
npm install
npm run dev
```

Open the printed URL (http://localhost:5180) in **Chrome or Edge** (for WebGPU). The app works in any modern browser via the offline rule-based assistant; full conversation needs WebGPU.

> The dev server sets `Cross-Origin-Opener-Policy`/`Cross-Origin-Embedder-Policy` headers, which WebLLM prefers.

## Architecture

```
src/
  ai/
    types.ts          Shared types
    modelCatalog.ts   Curated WebLLM models (metadata from WebLLM's own config)
    capabilities.ts   WebGPU + memory detection, recommendation, runnability
    webllmService.ts  Load (with progress) / stream / interrupt / unload / cache delete
    fallbackAssistant.ts  Rule-based assistant (no model, no network)
    rag.ts            Local retrieval over IndexedDB health data
    prompt.ts         System prompt + health-context assembly (privacy-gated)
    orchestrator.ts   Routes a turn → LLM or fallback
  db/
    database.ts       Dexie (IndexedDB) schema + types
    health.ts         Health record repositories (RAG corpus)
    conversations.ts  Conversation + message persistence
  voice/
    voiceService.ts   Web Speech API: TTS (on-device) + STT (opt-in, disclosed)
  state/              Zustand stores (assistant, models)
  components/         Dashboard, Assistant, Models
```

## Notes on voice

- **Text-to-speech** uses `speechSynthesis` — fully on-device, free.
- **Speech-to-text** uses the Web Speech API. In some browsers (e.g. Chrome) recognition is performed by the browser vendor's online service, so audio may leave the device. It is **free and keyless** but not guaranteed on-device, so it's kept **opt-in and disclosed**. The LLM itself always runs locally.

## Privacy

Health context is sent to the model only when you enable "Use my health data". Because inference is local, even then nothing leaves the device. No analytics, no telemetry, no server.
