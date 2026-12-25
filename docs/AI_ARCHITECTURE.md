# Vitara AI Architecture

**Local-first, on-device inference. Permanently free.**

This document is the source of truth for how Vitara's AI works and why it incurs **no AI usage bill**.

---

## 1. Hard constraints

These are non-negotiable and encoded throughout the codebase:

1. **No paid inference API.** No OpenAI, Claude, Gemini, Groq paid plans, OpenRouter credits, or any service requiring subscriptions/usage credits.
2. **No API keys.** The app ships and runs without any secret.
3. **No per-message charges.**
4. **Offline-capable.** Once a model is downloaded, conversations work with no network.
5. **Local data.** Conversations and health records live in on-device SQLite and never leave the device.
6. **No silent paid fallback.** If a feature would require a paid external service, it is disabled and disclosed, never auto-enabled.

The only user-facing cost is ordinary **internet** (one-time model download) and **electricity** (running inference).

---

## 2. Inference runtime

We use [`llama.rn`](https://github.com/mybigday/llama.rn), a React Native native module that embeds [llama.cpp](https://github.com/ggerganov/llama.cpp). This satisfies the requirement to "use an open-source local LLM runtime such as llama.cpp through a React Native native module" while avoiding a hand-written, bug-prone JNI layer.

- Models are **quantized GGUF** (typically Q4_K_M) to fit consumer-device RAM.
- Inference runs on **CPU** by default; llama.rn can offload layers to GPU where available.
- `llmService.ts` owns the single loaded context: load → stream tokens → stop → unload.

### Streaming & stop

Generation streams token-by-token via the llama.rn completion callback. A `stop()` call aborts the in-flight completion so the UI's **Stop generation** button is instant.

---

## 3. Model manager

`modelCatalog.ts` defines a curated list of **open-weight** models from legitimate sources (Hugging Face), each annotated with:

- Download size
- Minimum / recommended device RAM
- Estimated performance tier (tokens/sec class)
- Quantization

`deviceCapabilities.ts` inspects total RAM (`expo-device`) and CPU ABI to:

- Mark each catalog model as `runnable | tight | unsupported`
- Pick a **recommended** model for the current device
- Decide whether the device should fall back to the rule-based assistant entirely

`modelManager.ts` handles the lifecycle:

- **Download** with live progress (`expo-file-system` `createDownloadResumable`) — pausable/cancelable
- **List** locally installed models with on-disk sizes
- **Delete** a model to reclaim storage
- **Verify** a downloaded file is non-empty before marking it ready

Downloaded weights live under the app's document directory and are **git-ignored**; they are never bundled.

---

## 4. On-device RAG (personal health context)

`rag.ts` performs retrieval **entirely locally** against the SQLite health tables:

- Food logs, calorie intake, water, weight history, exercise, sleep, health reports, meal plans.
- A lightweight keyword/recency scorer selects the records relevant to the user's question (no embeddings server, no network).
- Retrieved records are summarized into a compact, token-budgeted context block.

`prompt.ts` assembles the final prompt:

```
[system persona + safety rules]
[user-approved health context  ← only if the user enabled context sharing]
[conversation history (windowed)]
[user message]
```

**Privacy gate:** health context is injected only when the user has toggled context sharing on. Because inference is local, even with context enabled, no personal data leaves the device.

---

## 5. Fallback assistant

`fallbackAssistant.ts` is a deterministic, rule-based assistant that needs **no model**. It answers common health questions using the same local RAG data (e.g. "how much water did I log today?", "what's my weight trend?") plus static guidance. It is used when:

- The device can't run any catalog model, or
- No model is downloaded yet, or
- The user explicitly selects it.

This guarantees the assistant is **always** useful, even on low-end hardware, with zero download.

---

## 6. Voice

`voiceService.ts` provides:

- **STT** via `expo-speech-recognition` — uses the platform's recognizer and prefers on-device/offline recognition where the OS supports it (`supportsOnDeviceRecognition()`).
- **TTS** via `expo-speech` — fully on-device.
- **Voice conversation mode** — STT → assistant turn → TTS, looped.
- **Microphone permission management** with clear rationale strings.

No audio is sent to Vitara servers (there are none) or any third party.

---

## 7. Data storage

All persistence is local SQLite (`expo-sqlite`):

- Health tables (see `src/db/schema.ts`)
- `conversations` and `messages`
- `models` metadata (which models are installed, selected)

No cloud sync is included. If sync is ever added it must be opt-in, disclosed, and must not route health data through a paid AI service.

---

## 8. What is explicitly NOT here

- No network calls to any LLM provider.
- No analytics SDK that ships health data off-device.
- No bundled API keys.

Any future contributor adding a paid dependency to the AI path is violating the core requirement in §1.
