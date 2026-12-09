import { useState } from 'react';
import { CheckCircle2, Circle, Plus, Target } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useSystemQueries } from '@/hooks/useSystemData';
import { useSystemStore } from '@/store/useSystemStore';
import { dataService } from '@/services/dataService';
import { Button } from '@/components/ui/Button';
import { Dialog, DialogContent } from '@/components/ui/Dialog';

export function GoalSystemPage() {
  const { userId, isDemo } = useAuth();
  const { goalsQuery, invalidateAll } = useSystemQueries();
  const pushNotification = useSystemStore((s) => s.pushNotification);
  const triggerMilestone = useSystemStore((s) => s.triggerMilestone);

  const goals = goalsQuery.data || [];
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [milestonesText, setMilestonesText] = useState('');
  const [saving, setSaving] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !title.trim()) return;
    setSaving(true);
    try {
      const milestones = milestonesText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
      await dataService.createGoal(
        userId,
        {
          title: title.trim(),
          description: description.trim() || null,
          target_date: targetDate || null,
          milestones,
        },
        isDemo
      );
      setTitle('');
      setDescription('');
      setTargetDate('');
      setMilestonesText('');
      setOpen(false);
      invalidateAll();
      pushNotification({
        kind: 'goal_milestone',
        title: 'Main Mission Created',
        message: title.trim(),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleMilestone = async (goalId: string, msId: string, nextCompleted: boolean) => {
    if (!userId) return;
    await dataService.toggleMilestone(userId, goalId, msId, nextCompleted, isDemo);
    invalidateAll();
    if (nextCompleted) {
      const goal = goals.find((g) => g.id === goalId);
      const remaining = (goal?.milestones || []).filter((m) => !m.completed && m.id !== msId).length;
      if (remaining === 0 && goal) {
        triggerMilestone({
          title: 'Main Mission Completed',
          subtitle: `All milestones for "${goal.title}" are complete.`,
        });
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl text-[#F5F3FF]">GOAL SYSTEM</h1>
          <p className="text-xs text-[#A5A0B8] mt-0.5">
            Track Main Missions and calculate progress directly from completed milestones.
          </p>
        </div>
        <Button onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" /> New Main Mission
        </Button>
      </div>

      {goals.length === 0 ? (
        <div className="system-panel rounded-2xl p-10 text-center space-y-3">
          <Target className="h-8 w-8 text-[#9B72FF] mx-auto" />
          <p className="font-display text-sm text-[#F5F3FF]">No Main Missions Active</p>
          <p className="text-xs text-[#A5A0B8]">Define a goal with milestones to track real measurable progress.</p>
          <Button size="sm" onClick={() => setOpen(true)}>
            Create First Goal
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {goals.map((goal) => (
            <div key={goal.id} className="system-panel rounded-2xl p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="font-data text-[10px] uppercase tracking-wider text-[#35D9F5]">
                    {goal.status}
                  </span>
                  <h2 className="font-heading text-lg font-semibold text-[#F5F3FF]">{goal.title}</h2>
                  {goal.description && (
                    <p className="text-xs text-[#A5A0B8] mt-1">{goal.description}</p>
                  )}
                </div>
                <span className="font-display text-lg text-[#9B72FF]">{goal.progress}%</span>
              </div>

              <div className="h-2 rounded-full bg-[#090914] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#9B72FF] to-[#35D9F5] transition-all duration-300"
                  style={{ width: `${goal.progress}%` }}
                />
              </div>

              {goal.target_date && (
                <p className="text-[11px] font-data text-[#716B86]">Target Date: {goal.target_date}</p>
              )}

              <div className="space-y-2 pt-1">
                <p className="text-xs font-data text-[#A5A0B8]">Milestones</p>
                {(goal.milestones || []).length === 0 ? (
                  <p className="text-xs text-[#716B86]">No milestones attached.</p>
                ) : (
                  <ul className="space-y-1.5">
                    {(goal.milestones || []).map((m) => (
                      <li key={m.id}>
                        <button
                          type="button"
                          onClick={() => void handleToggleMilestone(goal.id, m.id, !m.completed)}
                          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-xs hover:bg-[#1B1930] transition-colors cursor-pointer"
                        >
                          {m.completed ? (
                            <CheckCircle2 className="h-4 w-4 text-[#34D399] shrink-0" />
                          ) : (
                            <Circle className="h-4 w-4 text-[#9B72FF] shrink-0" />
                          )}
                          <span className={m.completed ? 'line-through text-[#716B86]' : 'text-[#F5F3FF]'}>
                            {m.title}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title="Create Main Mission">
          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <label htmlFor="g-title" className="block text-xs font-data text-[#A5A0B8] mb-1">
                Goal Title *
              </label>
              <input
                id="g-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full h-10 rounded-xl border border-[#9B72FF]/25 bg-[#090914] px-3 text-sm text-[#F5F3FF]"
              />
            </div>
            <div>
              <label htmlFor="g-desc" className="block text-xs font-data text-[#A5A0B8] mb-1">
                Description
              </label>
              <textarea
                id="g-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-xl border border-[#9B72FF]/25 bg-[#090914] p-3 text-sm text-[#F5F3FF]"
              />
            </div>
            <div>
              <label htmlFor="g-date" className="block text-xs font-data text-[#A5A0B8] mb-1">
                Target Date
              </label>
              <input
                id="g-date"
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full h-10 rounded-xl border border-[#9B72FF]/25 bg-[#090914] px-3 text-sm text-[#F5F3FF]"
              />
            </div>
            <div>
              <label htmlFor="g-ms" className="block text-xs font-data text-[#A5A0B8] mb-1">
                Milestones (one per line)
              </label>
              <textarea
                id="g-ms"
                rows={4}
                value={milestonesText}
                onChange={(e) => setMilestonesText(e.target.value)}
                placeholder={'Define scope\nComplete first draft\nFinal review'}
                className="w-full rounded-xl border border-[#9B72FF]/25 bg-[#090914] p-3 text-sm text-[#F5F3FF]"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={saving}>
                Create Mission
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
