import * as Device from 'expo-device';
import { Platform } from 'react-native';
import { MODEL_CATALOG } from './modelCatalog';
import type { CatalogModel, DeviceProfile, ModelAssessment, PerfTier, Runnability } from './types';

/**
 * Detects device capabilities BEFORE a user is allowed to download a model,
 * so we never offer a model the device can't realistically load.
 *
 * RAM estimate: a Q4_K_M model needs roughly its file size + ~20% for the
 * KV cache and runtime overhead. We compare that against total device RAM,
 * keeping headroom for the OS and the rest of the app.
 */

const MB = 1024 * 1024;

/** Fraction of total RAM we assume is realistically usable for inference. */
const USABLE_RAM_FRACTION = 0.55;

/** Below this total RAM, don't offer any LLM — use the fallback assistant. */
const MIN_RAM_FOR_ANY_LLM_MB = 1536;

let _cached: DeviceProfile | null = null;

export async function getDeviceProfile(): Promise<DeviceProfile> {
  if (_cached) return _cached;

  // expo-device exposes totalMemory in bytes on Android; may be null on iOS.
  const totalBytes = (Device.totalMemory as number | null) ?? null;
  const ramKnown = typeof totalBytes === 'number' && totalBytes > 0;

  // Conservative fallback when RAM is unknown (common on iOS): assume a
  // modest 3 GB so we neither over-promise nor block everything.
  const totalRamMb = ramKnown ? Math.round((totalBytes as number) / MB) : 3072;

  const supportedAbis = Device.supportedCpuArchitectures ?? [];
  const is64Bit =
    supportedAbis.some((a) => a.includes('64') || a.includes('v8') || a.includes('arm64')) ||
    Platform.OS === 'ios'; // modern iOS is always 64-bit

  const canRunLlmAtAll = totalRamMb >= MIN_RAM_FOR_ANY_LLM_MB && is64Bit;

  _cached = {
    totalRamMb,
    ramKnown,
    supportedAbis,
    is64Bit,
    deviceName: Device.deviceName ?? Device.modelName ?? null,
    canRunLlmAtAll,
  };
  return _cached;
}

/** Estimated RAM a model needs once loaded, in MB. */
export function estimatedModelRamMb(model: CatalogModel): number {
  return Math.round((model.sizeBytes / MB) * 1.2);
}

function assessOne(model: CatalogModel, profile: DeviceProfile): ModelAssessment {
  const needMb = estimatedModelRamMb(model);
  const usableMb = Math.round(profile.totalRamMb * USABLE_RAM_FRACTION);

  let runnability: Runnability;
  if (!profile.canRunLlmAtAll || !profile.is64Bit) {
    runnability = 'unsupported';
  } else if (needMb <= usableMb && profile.totalRamMb >= model.recommendedRamMb) {
    runnability = 'runnable';
  } else if (needMb <= usableMb && profile.totalRamMb >= model.minRamMb) {
    runnability = 'tight';
  } else {
    runnability = 'unsupported';
  }

  // Perf heuristic: smaller models + more headroom → faster.
  const headroom = usableMb - needMb;
  let perf: PerfTier;
  if (model.sizeBytes <= 500 * MB) perf = headroom > 1024 ? 'fast' : 'moderate';
  else if (model.sizeBytes <= 1024 * MB) perf = headroom > 1024 ? 'moderate' : 'slow';
  else perf = headroom > 2048 ? 'moderate' : headroom > 0 ? 'slow' : 'very-slow';

  const gb = (n: number) => (n / 1024).toFixed(1);
  let note: string;
  if (runnability === 'unsupported') {
    note = !profile.is64Bit
      ? 'Requires a 64-bit device.'
      : `Needs ~${gb(needMb)} GB; device has ${gb(profile.totalRamMb)} GB. Too large.`;
  } else if (runnability === 'tight') {
    note = `Should load but may be tight (~${gb(needMb)} GB needed, ${gb(profile.totalRamMb)} GB total). Close other apps.`;
  } else {
    note = `Comfortable fit (~${gb(needMb)} GB needed, ${gb(profile.totalRamMb)} GB total).`;
  }

  return { model, runnability, perf, note };
}

export async function assessCatalog(): Promise<ModelAssessment[]> {
  const profile = await getDeviceProfile();
  return MODEL_CATALOG.map((m) => assessOne(m, profile));
}

/**
 * Picks the recommended model for this device: the largest model that is
 * comfortably 'runnable'; falls back to the largest 'tight' one; otherwise
 * none (caller should use the fallback assistant).
 */
export async function recommendModel(): Promise<ModelAssessment | null> {
  const assessments = await assessCatalog();
  const bySize = [...assessments].sort((a, b) => b.model.sizeBytes - a.model.sizeBytes);
  return (
    bySize.find((a) => a.runnability === 'runnable') ??
    bySize.find((a) => a.runnability === 'tight') ??
    null
  );
}
