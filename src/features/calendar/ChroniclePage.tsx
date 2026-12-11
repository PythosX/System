import { useMemo, useState } from 'react';
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  format,
  isSameDay,
  startOfMonth,
  subMonths,
} from 'date-fns';
import { Bell, ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useSystemQueries } from '@/hooks/useSystemData';
import { useSystemStore } from '@/store/useSystemStore';
import { dataService } from '@/services/dataService';
import { formatInTimezone } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { Dialog, DialogContent } from '@/components/ui/Dialog';

export function ChroniclePage() {
  const { userId, isDemo } = useAuth();
  const { profileQuery, remindersQuery, tasksQuery, invalidateAll } = useSystemQueries();
  const pushNotification = useSystemStore((s) => s.pushNotification);

  const tz = profileQuery.data?.timezone || 'UTC';
  const reminders = remindersQuery.data || [];
  const tasks = tasksQuery.data || [];

  const [currentMonth, setCurrentMonth] = useState(() => new Date());
  const [selectedDay, setSelectedDay] = useState(() => new Date());
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [recurrence, setRecurrence] = useState('');
  const [saving, setSaving] = useState(false);

  const days = useMemo(() => {
    return eachDayOfInterval({
      start: startOfMonth(currentMonth),
      end: endOfMonth(currentMonth),
    });
  }, [currentMonth]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !title.trim() || !scheduledAt) return;
    setSaving(true);
    try {
      await dataService.createReminder(
        userId,
        {
          title: title.trim(),
          message: message.trim() || null,
          scheduled_at: new Date(scheduledAt).toISOString(),
          timezone: tz,
          recurrence_rule: recurrence || null,
        },
        isDemo
      );
      setTitle('');
      setMessage('');
      setScheduledAt('');
      setRecurrence('');
      setOpen(false);
      invalidateAll();
      pushNotification({
        kind: 'reminder_upcoming',
        title: 'Reminder Scheduled',
        message: `${title.trim()} (${tz})`,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!userId) return;
    await dataService.deleteReminder(userId, id, isDemo);
    invalidateAll();
  };

  const dayEvents = useMemo(() => {
    const dayRems = reminders.filter((r) => isSameDay(new Date(r.scheduled_at), selectedDay));
    const dayTasks = tasks.filter((t) => t.due_at && isSameDay(new Date(t.due_at), selectedDay));
    return { dayRems, dayTasks };
  }, [reminders, tasks, selectedDay]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl text-[#F5F3FF]">CHRONICLE</h1>
          <p className="text-xs text-[#A5A0B8] mt-0.5">
            Timezone-aware calendar and persistent reminders ({tz}).
          </p>
        </div>
        <Button onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" /> New Reminder
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Monthly Calendar */}
        <section className="lg:col-span-7 system-panel rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm text-[#F5F3FF]">
              {format(currentMonth, 'MMMM yyyy')}
            </h2>
            <div className="flex items-center gap-1">
              <Button
                size="icon"
                variant="ghost"
                aria-label="Previous month"
                onClick={() => setCurrentMonth((m) => subMonths(m, 1))}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                aria-label="Next month"
                onClick={() => setCurrentMonth((m) => addMonths(m, 1))}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-data text-[#716B86]">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: startOfMonth(currentMonth).getDay() }).map((_, i) => (
              <div key={`pad-${i}`} />
            ))}
            {days.map((day) => {
              const hasEvents =
                reminders.some((r) => isSameDay(new Date(r.scheduled_at), day)) ||
                tasks.some((t) => t.due_at && isSameDay(new Date(t.due_at), day));
              const isSelected = isSameDay(day, selectedDay);
              return (
                <button
                  key={day.toISOString()}
                  type="button"
                  onClick={() => setSelectedDay(day)}
                  className={`h-11 rounded-xl border text-xs font-data flex flex-col items-center justify-center transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[#35D9F5] bg-[#35D9F5]/15 text-[#F5F3FF]'
                      : 'border-white/5 bg-[#090914]/50 text-[#A5A0B8] hover:border-white/20'
                  }`}
                >
                  <span>{format(day, 'd')}</span>
                  {hasEvents && <span className="h-1 w-1 rounded-full bg-[#9B72FF] mt-0.5" />}
                </button>
              );
            })}
          </div>
        </section>

        {/* Selected Day & Upcoming Reminders */}
        <section className="lg:col-span-5 space-y-5">
          <div className="system-panel rounded-2xl p-5 space-y-3">
            <h2 className="font-display text-sm text-[#35D9F5]">
              {format(selectedDay, 'EEEE, MMM d')}
            </h2>
            {dayEvents.dayRems.length === 0 && dayEvents.dayTasks.length === 0 ? (
              <p className="text-xs text-[#A5A0B8]">No reminders or due quests on this date.</p>
            ) : (
              <div className="space-y-2">
                {dayEvents.dayRems.map((r) => (
                  <div key={r.id} className="rounded-xl bg-[#090914]/70 border border-white/10 p-3 flex justify-between gap-2">
                    <div>
                      <p className="text-xs font-medium text-[#F5F3FF]">{r.title}</p>
                      <p className="text-[11px] font-data text-[#35D9F5]">
                        {formatInTimezone(r.scheduled_at, tz)} • {r.status}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label="Delete reminder"
                      onClick={() => void handleDelete(r.id)}
                      className="text-[#716B86] hover:text-[#F87171] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
                {dayEvents.dayTasks.map((t) => (
                  <div key={t.id} className="rounded-xl bg-[#090914]/70 border border-[#9B72FF]/20 p-3">
                    <p className="text-xs text-[#F5F3FF]">Quest Due: {t.title}</p>
                    <p className="text-[11px] font-data text-[#9B72FF]">{formatInTimezone(t.due_at, tz)}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="system-panel rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-[#35D9F5]" />
              <h2 className="font-display text-sm text-[#F5F3FF]">ALL REMINDERS</h2>
            </div>
            {reminders.length === 0 ? (
              <p className="text-xs text-[#A5A0B8]">No reminders scheduled yet.</p>
            ) : (
              <ul className="space-y-2 max-h-60 overflow-y-auto">
                {reminders.map((r) => (
                  <li key={r.id} className="rounded-xl bg-[#090914]/60 border border-white/8 p-3 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs text-[#F5F3FF] truncate">{r.title}</p>
                      <p className="text-[11px] font-data text-[#716B86]">
                        {formatInTimezone(r.scheduled_at, tz)} • Status: {r.status}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label="Delete reminder"
                      onClick={() => void handleDelete(r.id)}
                      className="text-[#716B86] hover:text-[#F87171] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <p className="text-[11px] text-[#716B86]">
              Background Web Push delivery runs via <code className="text-[#35D9F5]">/api/reminders/process</code> when VAPID keys &amp; Netlify Scheduled Functions are configured.
            </p>
          </div>
        </section>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title="Schedule Reminder">
          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <label htmlFor="r-title" className="block text-xs font-data text-[#A5A0B8] mb-1">
                Title *
              </label>
              <input
                id="r-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full h-10 rounded-xl border border-[#9B72FF]/25 bg-[#090914] px-3 text-sm text-[#F5F3FF]"
              />
            </div>
            <div>
              <label htmlFor="r-msg" className="block text-xs font-data text-[#A5A0B8] mb-1">
                Message
              </label>
              <input
                id="r-msg"
                type="text"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full h-10 rounded-xl border border-[#9B72FF]/25 bg-[#090914] px-3 text-sm text-[#F5F3FF]"
              />
            </div>
            <div>
              <label htmlFor="r-when" className="block text-xs font-data text-[#A5A0B8] mb-1">
                Date &amp; Time ({tz}) *
              </label>
              <input
                id="r-when"
                type="datetime-local"
                required
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                className="w-full h-10 rounded-xl border border-[#9B72FF]/25 bg-[#090914] px-3 text-sm text-[#F5F3FF]"
              />
            </div>
            <div>
              <label htmlFor="r-rec" className="block text-xs font-data text-[#A5A0B8] mb-1">
                Recurrence
              </label>
              <select
                id="r-rec"
                value={recurrence}
                onChange={(e) => setRecurrence(e.target.value)}
                className="w-full h-10 rounded-xl border border-[#9B72FF]/25 bg-[#090914] px-3 text-sm text-[#F5F3FF]"
              >
                <option value="">One-time</option>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={saving}>
                Save Reminder
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
