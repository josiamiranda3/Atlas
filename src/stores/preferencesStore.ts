import { create } from 'zustand';
import { SupportedLanguage } from '@/types/i18n';

interface PreferencesState {
  language: SupportedLanguage;
  graphicsQuality: 'high' | 'balanced' | 'powerSaver';
  showAtmosphere: boolean;
  showStarfield: boolean;
  showCoordinatesHUD: boolean;
  measurementUnit: 'metric' | 'imperial';

  setLanguage: (lang: SupportedLanguage) => void;
  setGraphicsQuality: (quality: 'high' | 'balanced' | 'powerSaver') => void;
  setShowAtmosphere: (show: boolean) => void;
  setShowStarfield: (show: boolean) => void;
  setShowCoordinatesHUD: (show: boolean) => void;
  setMeasurementUnit: (unit: 'metric' | 'imperial') => void;
}

const STORAGE_LANG_KEY = 'atlas_earth_lang';
const getInitialLang = (): SupportedLanguage => {
  try {
    const saved = localStorage.getItem(STORAGE_LANG_KEY);
    if (saved === 'en' || saved === 'pt-BR') return saved;
  } catch {}
  return 'pt-BR'; // Default to Portuguese (Brazil) as specified
};

export const usePreferencesStore = create<PreferencesState>((set) => ({
  language: getInitialLang(),
  graphicsQuality: 'high',
  showAtmosphere: true,
  showStarfield: true,
  showCoordinatesHUD: true,
  measurementUnit: 'metric',

  setLanguage: (language) => {
    try {
      localStorage.setItem(STORAGE_LANG_KEY, language);
    } catch {}
    set({ language });
  },
  setGraphicsQuality: (graphicsQuality) => set({ graphicsQuality }),
  setShowAtmosphere: (showAtmosphere) => set({ showAtmosphere }),
  setShowStarfield: (showStarfield) => set({ showStarfield }),
  setShowCoordinatesHUD: (showCoordinatesHUD) => set({ showCoordinatesHUD }),
  setMeasurementUnit: (measurementUnit) => set({ measurementUnit }),
}));
