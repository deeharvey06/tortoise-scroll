import { create } from 'zustand';

export const PRIVACY_MODE_STORAGE_KEY = 'tortoise-scroll-privacy-mode';

function readPrivacyMode() {
  try {
    return localStorage.getItem(PRIVACY_MODE_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export const usePrivacyStore = create((set) => ({
  privacyMode: readPrivacyMode(),
  setPrivacyMode: (privacyMode) => {
    try {
      localStorage.setItem(PRIVACY_MODE_STORAGE_KEY, String(privacyMode));
    } catch {
      // Keep the in-memory preference when persistent storage is unavailable.
    }
    set({ privacyMode });
  },
  togglePrivacyMode: () =>
    set((state) => {
      const privacyMode = !state.privacyMode;
      try {
        localStorage.setItem(PRIVACY_MODE_STORAGE_KEY, String(privacyMode));
      } catch {
        // Keep the in-memory preference when persistent storage is unavailable.
      }
      return { privacyMode };
    }),
}));

export default usePrivacyStore;
