import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export type ActiveMode = 'helper' | 'requester';

interface ModeState {
  /** Mode yang aktif: 'helper' atau 'requester' */
  activeMode: ActiveMode;
  /** Toggle antara helper dan requester */
  toggleMode: () => void;
  /** Set mode secara eksplisit */
  setMode: (mode: ActiveMode) => void;
}

/**
 * Zustand store untuk dual-role toggle.
 * State dipersist ke localStorage supaya bertahan setelah refresh.
 */
export const useModeStore = create<ModeState>()(
  persist(
    (set, get) => ({
      activeMode: 'requester',

      toggleMode: () => {
        const current = get().activeMode;
        set({ activeMode: current === 'helper' ? 'requester' : 'helper' });
      },

      setMode: (mode: ActiveMode) => set({ activeMode: mode }),
    }),
    {
      name: 'symbiote-active-mode',
      storage: createJSONStorage(() => localStorage),
    }
  )
);
