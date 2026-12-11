import { useState } from 'react';
import { Bell, Download, ShieldAlert, Trash2 } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useSystemQueries } from '@/hooks/useSystemData';
import { useSystemStore } from '@/store/useSystemStore';
import { dataService, resetDemoDataset } from '@/services/dataService';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { Dialog, DialogContent } from '@/components/ui/Dialog';

function urlBase64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function SettingsPage() {
  const { userId, session, isDemo, signOut } = useAuth();
  const { profileQuery, invalidateAll } = useSystemQueries();
  const profile = profileQuery.data;

  const reducedMotion = useSystemStore((s) => s.reducedMotion);
  const setReducedMotion = useSystemStore((s) => s.setReducedMotion);
  const ttsEnabled = useSystemStore((s) => s.ttsEnabled);
  const setTtsEnabled = useSystemStore((s) => s.setTtsEnabled);
  const soundEnabled = useSystemStore((s) => s.soundEnabled);
  const setSoundEnabled = useSystemStore((s) => s.setSoundEnabled);
  const pushNotification = useSystemStore((s) => s.pushNotification);

  const [displayName, setDisplayName] = useState(profile?.display_name || '');
  const [timezone, setTimezone] = useState(profile?.timezone || 'UTC');
  const [aiStyle, setAiStyle] = useState<'concise' | 'balanced' | 'detailed'>(profile?.ai_style || 'balanced');
  const [saving, setSaving] = useState(false);
  const [pushStatus, setPushStatus] = useState<string | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    setSaving(true);
    try {
      await dataService.updateProfile(
        userId,
        {
          display_name: displayName.trim() || 'Operator',
          timezone: timezone.trim() || 'UTC',
          ai_style: aiStyle,
          reduced_motion: reducedMotion,
          tts_enabled: ttsEnabled,
          sound_effects_enabled: soundEnabled,
        },
        isDemo
      );
      invalidateAll();
      pushNotification({ kind: 'info', title: 'Settings Saved', message: 'Preferences updated.' });
    } finally {
      setSaving(false);
    }
  };

  const handleEnablePush = async () => {
    setPushStatus(null);
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      setPushStatus('Web Push is not supported in this browser.');
      return;
    }
    const vapidKey = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined;
    if (!vapidKey) {
      setPushStatus('VITE_VAPID_PUBLIC_KEY is not configured in .env.local.');
      return;
    }

    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      setPushStatus('Notification permission was not granted.');
      return;
    }

    const reg = await navigator.serviceWorker.register('/sw.js');
    const sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(vapidKey),
    });

    if (!isDemo && supabase && userId) {
      await supabase.from('push_subscriptions').upsert(
        {
          user_id: userId,
          endpoint: sub.endpoint,
          subscription_data: sub.toJSON(),
        },
        { onConflict: 'user_id,endpoint' }
      );
      await dataService.updateProfile(userId, { notification_enabled: true }, false);
      invalidateAll();
    }
    setPushStatus('Push notifications subscribed and saved.');
  };

  const handleExport = async () => {
    if (!userId) return;
    const exported = await dataService.exportAllUserData(userId, isDemo);
    const blob = new Blob([JSON.stringify(exported, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `system-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDeleteAccount = async () => {
    if (isDemo) {
      resetDemoDataset();
      setDeleteDialogOpen(false);
      await signOut();
      return;
    }
    if (!session?.access_token) return;
    const res = await fetch('/api/account/delete', {
      method: 'POST',
      headers: { Authorization: `Bearer ${session.access_token}` },
    });
    if (res.ok) {
      setDeleteDialogOpen(false);
      await signOut();
    } else {
      pushNotification({ kind: 'error', title: 'Delete Failed', message: 'Unable to delete account.' });
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="font-display text-2xl text-[#F5F3FF]">SETTINGS</h1>
        <p className="text-xs text-[#A5A0B8] mt-0.5">
          Manage your profile, accessibility, voice, notifications, and data privacy.
        </p>
      </div>

      <form onSubmit={handleSaveProfile} className="system-panel rounded-2xl p-6 space-y-5">
        <h2 className="font-display text-sm text-[#35D9F5]">PROFILE &amp; AI PREFERENCES</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="s-name" className="block text-xs font-data text-[#A5A0B8] mb-1">
              Display Name
            </label>
            <input
              id="s-name"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full h-10 rounded-xl border border-[#9B72FF]/25 bg-[#090914] px-3 text-sm text-[#F5F3FF]"
            />
          </div>
          <div>
            <label htmlFor="s-tz" className="block text-xs font-data text-[#A5A0B8] mb-1">
              Timezone
            </label>
            <input
              id="s-tz"
              type="text"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="w-full h-10 rounded-xl border border-[#9B72FF]/25 bg-[#090914] px-3 text-sm text-[#F5F3FF]"
            />
          </div>
        </div>

        <div>
          <label htmlFor="s-style" className="block text-xs font-data text-[#A5A0B8] mb-1">
            AI Response Style
          </label>
          <select
            id="s-style"
            value={aiStyle}
            onChange={(e) => setAiStyle(e.target.value as typeof aiStyle)}
            className="w-full h-10 rounded-xl border border-[#9B72FF]/25 bg-[#090914] px-3 text-sm text-[#F5F3FF]"
          >
            <option value="concise">Concise</option>
            <option value="balanced">Balanced</option>
            <option value="detailed">Detailed</option>
          </select>
        </div>

        <div className="space-y-2.5 pt-2">
          <label className="flex items-center justify-between rounded-xl border border-white/10 bg-[#090914]/60 p-3.5 cursor-pointer">
            <span className="text-xs text-[#F5F3FF]">Speak AI responses (Text-to-Speech)</span>
            <input
              type="checkbox"
              checked={ttsEnabled}
              onChange={(e) => setTtsEnabled(e.target.checked)}
              className="h-4 w-4 accent-[#35D9F5]"
            />
          </label>

          <label className="flex items-center justify-between rounded-xl border border-white/10 bg-[#090914]/60 p-3.5 cursor-pointer">
            <span className="text-xs text-[#F5F3FF]">Optional UI notification sound effects</span>
            <input
              type="checkbox"
              checked={soundEnabled}
              onChange={(e) => setSoundEnabled(e.target.checked)}
              className="h-4 w-4 accent-[#35D9F5]"
            />
          </label>

          <label className="flex items-center justify-between rounded-xl border border-white/10 bg-[#090914]/60 p-3.5 cursor-pointer">
            <span className="text-xs text-[#F5F3FF]">Reduced motion (disables background videos &amp; heavy transitions)</span>
            <input
              type="checkbox"
              checked={reducedMotion}
              onChange={(e) => setReducedMotion(e.target.checked)}
              className="h-4 w-4 accent-[#35D9F5]"
            />
          </label>
        </div>

        <Button type="submit" loading={saving}>
          Save Preferences
        </Button>
      </form>

      {/* Push Notifications */}
      <section className="system-panel rounded-2xl p-6 space-y-3">
        <h2 className="font-display text-sm text-[#35D9F5] flex items-center gap-2">
          <Bell className="h-4 w-4" /> WEB PUSH NOTIFICATIONS
        </h2>
        <p className="text-xs text-[#A5A0B8] leading-relaxed">
          Background reminders require browser permission, a registered service worker, server-side VAPID keys, and the Netlify Scheduled Function enabled by deployment. Scheduled delivery runs every five minutes (UTC); see README for setup details.
        </p>
        <Button type="button" variant="outline" onClick={() => void handleEnablePush()}>
          Enable Browser Push Notifications
        </Button>
        {pushStatus && <p className="text-xs text-[#35D9F5]">{pushStatus}</p>}
      </section>

      {/* Data Export & Account Deletion */}
      <section className="system-panel rounded-2xl p-6 space-y-4">
        <h2 className="font-display text-sm text-[#F5F3FF] flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-[#F05BCB]" /> DATA &amp; ACCOUNT
        </h2>
        <div className="flex flex-wrap gap-3">
          <Button type="button" variant="outline" onClick={() => void handleExport()}>
            <Download className="h-4 w-4" /> Export All Data (JSON)
          </Button>
          <Button type="button" variant="danger" onClick={() => setDeleteDialogOpen(true)}>
            <Trash2 className="h-4 w-4" /> {isDemo ? 'Reset Demo Data' : 'Delete Account'}
          </Button>
        </div>
      </section>

      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent
          title={isDemo ? 'Reset Demo Data' : 'Delete Account'}
          description="This action permanently removes your stored data and cannot be undone."
        >
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={() => void handleDeleteAccount()}>
              Confirm
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
