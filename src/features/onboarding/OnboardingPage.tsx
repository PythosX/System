import { useState } from 'react';
import { BookOpen, Check, Zap } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useSystemQueries } from '@/hooks/useSystemData';
import { useSystemStore } from '@/store/useSystemStore';
import { dataService } from '@/services/dataService';
import { getDeviceTimezone } from '@/lib/utils';
import { AmbientVideoBackdrop } from '@/components/system/AmbientVideoBackdrop';
import { Button } from '@/components/ui/Button';
import type { SystemMode } from '@/types/database';

export function OnboardingPage() {
  const { userId, isDemo } = useAuth();
  const { profileQuery, invalidateAll } = useSystemQueries();
  const setMode = useSystemStore((s) => s.setMode);

  const [displayName, setDisplayName] = useState(profileQuery.data?.display_name || 'Operator');
  const [timezone, setTimezone] = useState(profileQuery.data?.timezone || getDeviceTimezone());
  const [routine, setRoutine] = useState(profileQuery.data?.daily_routine || '');
  const [selectedMode, setSelectedMode] = useState<SystemMode>('upgrade');
  const [notificationsWanted, setNotificationsWanted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    setSaving(true);
    setError(null);
    try {
      await dataService.updateProfile(
        userId,
        {
          display_name: displayName.trim() || 'Operator',
          timezone: timezone.trim() || getDeviceTimezone(),
          daily_routine: routine.trim() || null,
          selected_mode: selectedMode,
          notification_enabled: notificationsWanted,
          onboarding_completed: true,
        },
        isDemo
      );
      setMode(selectedMode);
      invalidateAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save onboarding settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center p-4 lg:p-8 system-grid-bg">
      <AmbientVideoBackdrop assetKey="upgradeAtmosphere" opacityClass="opacity-25" />

      <form
        onSubmit={handleComplete}
        className="w-full max-w-2xl system-panel-elevated rounded-2xl p-6 sm:p-8 space-y-6"
      >
        <div>
          <p className="font-badge text-[10px] tracking-[0.25em] text-[#35D9F5] uppercase">
            Initial Calibration
          </p>
          <h1 className="font-display text-2xl text-[#F5F3FF] mt-1">
            Configure Your System Profile
          </h1>
          <p className="text-xs text-[#A5A0B8] mt-1">
            Optional fields can be skipped or updated anytime in Settings.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="ob-name" className="block text-xs font-data text-[#A5A0B8] mb-1.5">
              Display Name *
            </label>
            <input
              id="ob-name"
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full h-10 rounded-xl border border-[#9B72FF]/25 bg-[#090914] px-3 text-sm text-[#F5F3FF] focus:border-[#35D9F5] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="ob-tz" className="block text-xs font-data text-[#A5A0B8] mb-1.5">
              Preferred Timezone *
            </label>
            <input
              id="ob-tz"
              type="text"
              required
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="w-full h-10 rounded-xl border border-[#9B72FF]/25 bg-[#090914] px-3 text-sm text-[#F5F3FF] focus:border-[#35D9F5] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label htmlFor="ob-routine" className="block text-xs font-data text-[#A5A0B8] mb-1.5">
            Preferred Daily Routine (Optional)
          </label>
          <input
            id="ob-routine"
            type="text"
            value={routine}
            onChange={(e) => setRoutine(e.target.value)}
            placeholder="e.g., 08:00 Deep Work • 19:00 Study Review"
            className="w-full h-10 rounded-xl border border-[#9B72FF]/25 bg-[#090914] px-3 text-sm text-[#F5F3FF] placeholder:text-[#716B86] focus:border-[#35D9F5] focus:outline-none"
          />
        </div>

        <div className="space-y-2">
          <p className="text-xs font-data text-[#A5A0B8]">Select Initial Mode</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setSelectedMode('upgrade')}
              className={`rounded-xl p-4 text-left border transition-all cursor-pointer ${
                selectedMode === 'upgrade'
                  ? 'border-[#9B72FF] bg-[#9B72FF]/15'
                  : 'border-white/10 bg-[#141426] hover:border-white/25'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 font-display text-xs text-[#9B72FF]">
                  <Zap className="h-4 w-4" /> UPGRADE MODE
                </span>
                {selectedMode === 'upgrade' && <Check className="h-4 w-4 text-[#9B72FF]" />}
              </div>
              <p className="text-xs text-[#A5A0B8] mt-1.5">
                Everyday quests, goals, reminders, and Memory Vault.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setSelectedMode('exam')}
              className={`rounded-xl p-4 text-left border transition-all cursor-pointer ${
                selectedMode === 'exam'
                  ? 'border-[#35D9F5] bg-[#35D9F5]/15'
                  : 'border-white/10 bg-[#141426] hover:border-white/25'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 font-display text-xs text-[#35D9F5]">
                  <BookOpen className="h-4 w-4" /> EXAM MODE
                </span>
                {selectedMode === 'exam' && <Check className="h-4 w-4 text-[#35D9F5]" />}
              </div>
              <p className="text-xs text-[#A5A0B8] mt-1.5">
                Adaptive study plans, subject tracking, and Training Room.
              </p>
            </button>
          </div>
        </div>

        <label className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#141426] p-3.5 cursor-pointer">
          <input
            type="checkbox"
            checked={notificationsWanted}
            onChange={(e) => setNotificationsWanted(e.target.checked)}
            className="h-4 w-4 accent-[#35D9F5]"
          />
          <span className="text-xs text-[#A5A0B8]">
            I want to configure reminder notifications (browser permission can be granted in Settings).
          </span>
        </label>

        {error && <p className="text-xs text-[#F87171]">{error}</p>}

        <Button type="submit" loading={saving} className="w-full">
          Initialize System Control Center
        </Button>
      </form>
    </div>
  );
}
