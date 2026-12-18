// Persistent storage for Cosmic Courier progress & settings

const STORAGE_KEY = 'cosmic_courier_save_v1';

const DEFAULT_DATA = {
  unlockedLevel: 1,
  bestScores: {
    1: 0,
    2: 0
  },
  bestTimes: {
    1: 0,
    2: 0
  },
  settings: {
    musicVolume: 0.6,
    sfxVolume: 0.75,
    muted: false,
    controlScheme: 'both'
  }
};

const Storage = {
  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(DEFAULT_DATA);
      const parsed = JSON.parse(raw);
      return {
        unlockedLevel: typeof parsed.unlockedLevel === 'number' ? parsed.unlockedLevel : 1,
        bestScores: {
          1: parsed.bestScores?.[1] || 0,
          2: parsed.bestScores?.[2] || 0
        },
        bestTimes: {
          1: parsed.bestTimes?.[1] || 0,
          2: parsed.bestTimes?.[2] || 0
        },
        settings: {
          musicVolume: parsed.settings?.musicVolume ?? DEFAULT_DATA.settings.musicVolume,
          sfxVolume: parsed.settings?.sfxVolume ?? DEFAULT_DATA.settings.sfxVolume,
          muted: Boolean(parsed.settings?.muted),
          controlScheme: parsed.settings?.controlScheme || 'both'
        }
      };
    } catch {
      return structuredClone(DEFAULT_DATA);
    }
  },

  save(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota or privacy mode errors
    }
  },

  reset() {
    const fresh = structuredClone(DEFAULT_DATA);
    this.save(fresh);
    return fresh;
  }
};
