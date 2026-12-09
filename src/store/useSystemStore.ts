import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { SystemMode } from '@/types/database';

export type OrbState = 'idle' | 'listening' | 'thinking' | 'responding';

export type NotificationKind =
  | 'quest_created'
  | 'quest_completed'
  | 'reminder_upcoming'
  | 'goal_milestone'
  | 'study_completed'
  | 'study_updated'
  | 'ai_response'
  | 'achievement'
  | 'error'
  | 'info';

export interface SystemNotification {
  id: string;
  kind: NotificationKind;
  title: string;
  message: string;
  createdAt: number;
  actionLabel?: string;
  onAction?: () => void;
}

export interface MilestoneCelebration {
  title: string;
  subtitle: string;
}

interface SystemStoreState {
  mode: SystemMode;
  isModeTransitioning: boolean;
  demoMode: boolean;
  orbState: OrbState;
  assistantOpen: boolean;
  notifications: SystemNotification[];
  milestoneCelebration: MilestoneCelebration | null;
  reducedMotion: boolean;
  soundEnabled: boolean;
  ttsEnabled: boolean;
  setMode: (mode: SystemMode) => void;
  setDemoMode: (enabled: boolean) => void;
  setOrbState: (state: OrbState) => void;
  setAssistantOpen: (open: boolean) => void;
  toggleAssistant: () => void;
  pushNotification: (n: Omit<SystemNotification, 'id' | 'createdAt'>) => void;
  dismissNotification: (id: string) => void;
  triggerMilestone: (m: MilestoneCelebration) => void;
  dismissMilestone: () => void;
  setReducedMotion: (v: boolean) => void;
  setSoundEnabled: (v: boolean) => void;
  setTtsEnabled: (v: boolean) => void;
}

export const useSystemStore = create<SystemStoreState>()(
  persist(
    (set) => ({
      mode: 'upgrade',
      isModeTransitioning: false,
      demoMode: false,
      orbState: 'idle',
      assistantOpen: false,
      notifications: [],
      milestoneCelebration: null,
      reducedMotion: false,
      soundEnabled: false,
      ttsEnabled: false,

      setMode: (mode) => {
        set({ isModeTransitioning: true, mode });
        setTimeout(() => set({ isModeTransitioning: false }), 420);
      },

      setDemoMode: (demoMode) => set({ demoMode }),
      setOrbState: (orbState) => set({ orbState }),
      setAssistantOpen: (assistantOpen) => set({ assistantOpen }),
      toggleAssistant: () => set((s) => ({ assistantOpen: !s.assistantOpen })),

      pushNotification: (n) => {
        const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        set((s) => ({
          notifications: [{ ...n, id, createdAt: Date.now() }, ...s.notifications].slice(0, 5),
        }));
        setTimeout(() => {
          set((s) => ({
            notifications: s.notifications.filter((item) => item.id !== id),
          }));
        }, 5500);
      },

      dismissNotification: (id) =>
        set((s) => ({
          notifications: s.notifications.filter((item) => item.id !== id),
        })),

      triggerMilestone: (milestoneCelebration) => set({ milestoneCelebration }),
      dismissMilestone: () => set({ milestoneCelebration: null }),
      setReducedMotion: (reducedMotion) => set({ reducedMotion }),
      setSoundEnabled: (soundEnabled) => set({ soundEnabled }),
      setTtsEnabled: (ttsEnabled) => set({ ttsEnabled }),
    }),
    {
      name: 'system-ui-preferences',
      partialize: (state) => ({
        mode: state.mode,
        demoMode: state.demoMode,
        reducedMotion: state.reducedMotion,
        soundEnabled: state.soundEnabled,
        ttsEnabled: state.ttsEnabled,
      }),
    }
  )
);
