export const SETTINGS_KEY = 'topac_settings_v1';

export const DEFAULT_SETTINGS = {
  // Görüntü & Grafik
  quality: 'cinematic', // 'cinematic' | 'high' | 'performance'
  pixelRatio: 2,        // 0.75 | 1 | 1.5 | 2
  shadows: true,
  bloom: true,
  bloomStrength: 0.24,  // 0 .. 0.8
  vignette: true,
  smaa: true,
  exposure: 1.02,       // 0.70 .. 1.45
  speedlines: true,
  showFps: false,

  // Ses & Müzik
  masterEnabled: true,
  masterVolume: 0.85,
  musicVolume: 0.32,
  sfxVolume: 0.85,
  spinVolume: 0.85,
  voiceVolume: 0.90,
  turkishSpeech: true,
  showSubtitles: true,

  // Kamera & Oynanış
  fov: 56,              // 45 .. 80
  mouseSensitivity: 1.0,// 0.3 .. 2.5
  invertY: false,
  screenShake: 1.0,     // 0 .. 1.5
  defaultLockOn: true,
  aiDifficulty: 'normal', // 'easy' | 'normal' | 'hard'
  showMinimap: true,
  showCtrlHints: true,
  touchControls: 'auto', // 'auto' | 'on' | 'off'

  // Tuş Atamaları
  keybinds: {
    dash: 'ShiftLeft',
    jump: 'Space',
    skillQ: 'KeyQ',
    skillE: 'KeyE',
    skillR: 'KeyR',
    lockOn: 'Tab',
    interact: 'KeyF',
  },
};

export const QUALITY_PRESETS = {
  cinematic: { quality: 'cinematic', pixelRatio: 2, shadows: true, bloom: true, bloomStrength: 0.24, vignette: true, smaa: true, speedlines: true },
  high: { quality: 'high', pixelRatio: 1.5, shadows: true, bloom: true, bloomStrength: 0.16, vignette: true, smaa: true, speedlines: true },
  performance: { quality: 'performance', pixelRatio: 1, shadows: false, bloom: false, bloomStrength: 0, vignette: false, smaa: false, speedlines: false },
};

export function cloneDefaults() {
  return {
    ...DEFAULT_SETTINGS,
    keybinds: { ...DEFAULT_SETTINGS.keybinds },
  };
}

export function mergeSettings(raw) {
  const base = cloneDefaults();
  if (!raw || typeof raw !== 'object') return base;
  return {
    ...base,
    ...raw,
    keybinds: {
      ...base.keybinds,
      ...(raw.keybinds && typeof raw.keybinds === 'object' ? raw.keybinds : {}),
    },
  };
}

export function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) return mergeSettings(JSON.parse(raw));
  } catch (e) {}
  return cloneDefaults();
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (e) {}
}

export function resetSettings() {
  const fresh = cloneDefaults();
  saveSettings(fresh);
  return fresh;
}

export function formatKeyCode(code) {
  if (!code) return '-';
  const map = {
    ShiftLeft: 'SHIFT',
    ShiftRight: 'R-SHIFT',
    ControlLeft: 'CTRL',
    ControlRight: 'R-CTRL',
    AltLeft: 'ALT',
    AltRight: 'R-ALT',
    Space: 'SPACE',
    Tab: 'TAB',
    Enter: 'ENTER',
    Escape: 'ESC',
    ArrowUp: '↑',
    ArrowDown: '↓',
    ArrowLeft: '←',
    ArrowRight: '→',
  };
  if (map[code]) return map[code];
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  return code.toUpperCase();
}
