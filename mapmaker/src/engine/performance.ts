// Editor performance settings: how much the editor draws and how sharply. They never change the
// exported image, which is always made at full quality.

export type PerfMode = 'auto' | 'high' | 'balanced' | 'low' | 'custom';

export interface PerfSettings {
  sharpness: 'high' | 'normal' | 'low'; // canvas pixels per screen pixel: up to 1.5 / 1 / 0.75
  lighting: 'full' | 'simple' | 'off'; // in the editor: wall shadows and glow / plain pools / none
  objectShadows: boolean; // soft shadows under objects in the editor
  layerQuality: 'high' | 'low'; // terrain and water bitmaps: 2048 / 1024 px
  preload: boolean; // prepare textures and previews in the background after start
  uiEffects: boolean; // interface animations, blur and shadows
}

export const PERF_PRESETS: Record<'high' | 'balanced' | 'low', PerfSettings> = {
  high: { sharpness: 'high', lighting: 'full', objectShadows: true, layerQuality: 'high', preload: true, uiEffects: true },
  balanced: { sharpness: 'normal', lighting: 'full', objectShadows: true, layerQuality: 'high', preload: true, uiEffects: false },
  low: { sharpness: 'low', lighting: 'simple', objectShadows: false, layerQuality: 'low', preload: false, uiEffects: false },
};

// Picks a preset from what the browser tells about the device.
export function detectPerfPreset(): 'high' | 'balanced' | 'low' {
  if (typeof navigator === 'undefined') return 'high';
  const cores = navigator.hardwareConcurrency || 4;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  const touch = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;
  const small = typeof window !== 'undefined' && window.innerWidth <= 860;
  const phone = Boolean(touch && small);
  if (cores <= 2 || memory <= 2 || (phone && (cores <= 4 || memory <= 3))) return 'low';
  if (cores <= 4 || memory <= 4 || phone) return 'balanced';
  return 'high';
}

export function resolvePerf(mode: PerfMode, custom: PerfSettings): PerfSettings {
  if (mode === 'custom') return custom;
  return PERF_PRESETS[mode === 'auto' ? detectPerfPreset() : mode];
}

// Numbers the renderer uses for a setting.
export function perfNumbers(p: PerfSettings) {
  return {
    maxDpr: p.sharpness === 'high' ? 1.5 : p.sharpness === 'normal' ? 1 : 0.75,
    layerLimit: p.layerQuality === 'high' ? 2048 : 1024,
    // Device pixels the cached map bitmap may hold (the whole map when it fits).
    frameBudget: p.layerQuality === 'high' ? 12_000_000 : 5_000_000,
    margin: 256,
  };
}
