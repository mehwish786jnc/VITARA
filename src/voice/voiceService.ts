import * as Speech from 'expo-speech';
import {
  ExpoSpeechRecognitionModule,
  type ExpoSpeechRecognitionResultEvent,
  type ExpoSpeechRecognitionErrorEvent,
} from 'expo-speech-recognition';

/**
 * On-device voice: speech-to-text via expo-speech-recognition (uses the
 * platform recognizer, with on-device/offline recognition where the OS
 * supports it) and text-to-speech via expo-speech (fully on-device).
 *
 * No audio is sent anywhere by this app.
 */

// ---- Microphone / recognition permission -----------------------------

export async function ensureMicPermission(): Promise<boolean> {
  try {
    const result = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
    return result.granted;
  } catch {
    return false;
  }
}

// ---- Speech-to-text ---------------------------------------------------

export interface SttCallbacks {
  onPartial?: (text: string) => void;
  onFinal?: (text: string) => void;
  onError?: (message: string) => void;
  onEnd?: () => void;
}

let sttActive = false;
let subscriptions: { remove: () => void }[] = [];

function clearSubscriptions(): void {
  for (const s of subscriptions) {
    try {
      s.remove();
    } catch {
      /* ignore */
    }
  }
  subscriptions = [];
}

export async function startListening(cb: SttCallbacks, locale = 'en-US'): Promise<void> {
  const ok = await ensureMicPermission();
  if (!ok) {
    cb.onError?.('Microphone permission denied.');
    return;
  }

  clearSubscriptions();

  // Prefer on-device recognition when the platform supports it (offline-friendly).
  let onDevice = false;
  try {
    onDevice = ExpoSpeechRecognitionModule.supportsOnDeviceRecognition();
  } catch {
    onDevice = false;
  }

  subscriptions.push(
    ExpoSpeechRecognitionModule.addListener('result', (e: ExpoSpeechRecognitionResultEvent) => {
      const text = e.results?.[0]?.transcript ?? '';
      if (!text) return;
      if (e.isFinal) cb.onFinal?.(text);
      else cb.onPartial?.(text);
    }),
    ExpoSpeechRecognitionModule.addListener('error', (e: ExpoSpeechRecognitionErrorEvent) => {
      sttActive = false;
      cb.onError?.(e.message || e.error || 'Speech recognition error.');
    }),
    ExpoSpeechRecognitionModule.addListener('end', () => {
      sttActive = false;
      cb.onEnd?.();
    }),
  );

  try {
    ExpoSpeechRecognitionModule.start({
      lang: locale,
      interimResults: true,
      continuous: false,
      requiresOnDeviceRecognition: onDevice,
      addsPunctuation: true,
    });
    sttActive = true;
  } catch (err) {
    sttActive = false;
    cb.onError?.(err instanceof Error ? err.message : 'Could not start recognition.');
  }
}

export async function stopListening(): Promise<void> {
  try {
    ExpoSpeechRecognitionModule.stop();
  } catch {
    /* ignore */
  }
  sttActive = false;
}

export async function cancelListening(): Promise<void> {
  try {
    ExpoSpeechRecognitionModule.abort();
  } catch {
    /* ignore */
  }
  clearSubscriptions();
  sttActive = false;
}

export function isListening(): boolean {
  return sttActive;
}

/** Whether speech recognition services are available on this device. */
export async function isSttAvailable(): Promise<boolean> {
  try {
    return ExpoSpeechRecognitionModule.isRecognitionAvailable();
  } catch {
    return false;
  }
}

// ---- Text-to-speech ---------------------------------------------------

export interface TtsOptions {
  onDone?: () => void;
  onError?: () => void;
  rate?: number;
  pitch?: number;
  language?: string;
}

export function speak(text: string, opts: TtsOptions = {}): void {
  Speech.speak(text, {
    rate: opts.rate ?? 1.0,
    pitch: opts.pitch ?? 1.0,
    language: opts.language ?? 'en-US',
    onDone: opts.onDone,
    onError: opts.onError,
  });
}

export function stopSpeaking(): void {
  Speech.stop();
}

export async function isSpeaking(): Promise<boolean> {
  return Speech.isSpeakingAsync();
}
