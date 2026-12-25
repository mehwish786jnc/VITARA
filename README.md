# Vitara

**Your Health. Your Rhythm.**

A health companion app with a **permanently-free, on-device AI assistant**. No cloud AI, no API keys, no per-message charges, no subscriptions. The assistant runs an open-weight LLM directly on the user's device using [`llama.rn`](https://github.com/mybigday/llama.rn) (a React Native native module wrapping [llama.cpp](https://github.com/ggerganov/llama.cpp)).

> See [docs/AI_ARCHITECTURE.md](docs/AI_ARCHITECTURE.md) for the full design and the no-paid-API guarantee.

## The cost guarantee

Vitara's core AI functionality depends on **zero recurring paid services**:

- ❌ No OpenAI / Claude / Gemini / Groq / OpenRouter or any paid inference API
- ❌ No API keys
- ❌ No per-message charges or subscriptions
- ✅ Inference runs locally on the device (CPU, quantized GGUF models)
- ✅ Works offline once a model is downloaded
- ✅ Conversations and health data stay on-device (local SQLite)
- ✅ Rule-based fallback assistant for devices that can't run an LLM

The only costs a user may incur are **ordinary internet and electricity** when downloading a model. There is no AI usage bill, ever. Any feature that would require an external paid service is **disabled and clearly disclosed** — never silently introduced as a fallback.

## Why Expo + a dev client (not Expo Go)

On-device inference requires native code, so the app runs through a **custom Expo dev client**, not Expo Go.

```bash
npm install
npx expo prebuild          # generates native android/ios projects
npm run android            # builds + installs the dev client on a device/emulator
```

> A physical Android device with ≥ 4 GB RAM is recommended for running a model. Emulators work but are slow for inference.

## Architecture at a glance

```
src/
  ai/
    types.ts              Shared AI types
    modelCatalog.ts       Curated open-weight GGUF models (sizes, RAM needs, perf)
    deviceCapabilities.ts Detects RAM/ABI, decides which models a device can run
    modelManager.ts       Download (with progress) / list / delete local models
    llmService.ts         llama.rn wrapper: load, stream, stop, unload
    fallbackAssistant.ts  Deterministic rule-based assistant (no LLM needed)
    rag.ts                Local retrieval over the health DB (on-device RAG)
    prompt.ts             System prompt + health-context assembly
    orchestrator.ts       Routes a user turn → RAG → LLM or fallback
  db/
    database.ts           expo-sqlite connection + migrations
    schema.ts             Tables for health data, conversations, model metadata
    repositories/         Typed data access (health, conversations)
  voice/
    voiceService.ts       On-device STT (@react-native-voice/voice) + TTS (expo-speech)
  state/                  Zustand stores (assistant, models)
  theme/                  Design tokens
app/                      expo-router screens (dashboard, assistant, models)
```

## Status

This is the **foundation** scaffold. The AI subsystem (model manager, inference, RAG, fallback, conversation storage) and the local health data layer are implemented. Health-tracking UI is intentionally minimal — extend the screens under `app/` and the repositories under `src/db/repositories/`.

See [docs/AI_ARCHITECTURE.md](docs/AI_ARCHITECTURE.md) for the data-privacy model and how personal health context is injected into prompts only with user approval.
