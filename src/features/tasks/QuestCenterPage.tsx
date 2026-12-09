import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Edit3,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useSystemQueries } from '@/hooks/useSystemData';
import { useSystemStore } from '@/store/useSystemStore';
import { dataService } from '@/services/dataService';
import { formatInTimezone } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { DialogContent, Dialog } from '@/components/ui/Dialog';
import type { Task, TaskPriority, TaskStatus } from '@/types/database';

export function QuestCenterPage() {
  const { userId, isDemo } = useAuth();
  const { profileQuery, tasksQuery, invalidateAll } = useSystemQueries();
  const pushNotification = useSystemStore((s) => s.pushNotification);
  const triggerMilestone = useSystemStore((s) => s.triggerMilestone);

  const tz = profileQuery.data?.timezone || 'UTC';
  const tasks = tasksQuery.data || [];

  const [viewMode, setViewMode] = useState<'list' | 'board'>('list');
  const [statusFilter, setStatusFilter] = useState<'active' | 'completed' | 'overdue' | 'all'>('active');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'created' | 'due' | 'priority'>('created');

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('normal');
  const [category, setCategory] = useState('General');
  const [dueAt, setDueAt] = useState('');
  const [recurringRule, setRecurringRule] = useState('');
  const [saving, setSaving] = useState(false);

  const openCreate = () => {
    setEditingTask(null);
    setTitle('');
    setDescription('');
    setPriority('normal');
    setCategory('General');
    setDueAt('');
    setRecurringRule('');
    setDialogOpen(true);
  };

  const openEdit = (t: Task) => {
    setEditingTask(t);
    setTitle(t.title);
    setDescription(t.description || '');
    setPriority(t.priority);
    setCategory(t.category);
    setDueAt(t.due_at ? t.due_at.slice(0, 16) : '');
    setRecurringRule(t.recurring_rule || '');
    setDialogOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !title.trim()) return;
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim() || null,
        priority,
        category: category.trim() || 'General',
        due_at: dueAt ? new Date(dueAt).toISOString() : null,
        timezone: tz,
        recurring_rule: recurringRule || null,
      };
      if (editingTask) {
        await dataService.updateTask(userId, editingTask.id, payload, isDemo);
        pushNotification({ kind: 'info', title: 'Quest Updated', message: payload.title });
      } else {
        await dataService.createTask(userId, payload, isDemo);
        pushNotification({ kind: 'quest_created', title: 'New Quest Accepted', message: payload.title });
      }
      setDialogOpen(false);
      invalidateAll();
    } catch (err) {
      pushNotification({
        kind: 'error',
        title: 'Save Failed',
        message: err instanceof Error ? err.message : 'Unable to save quest.',
      });
    } finally {
      setSaving(false);
    }
  };

  const toggleComplete = async (task: Task) => {
    if (!userId) return;
    const nextStatus: TaskStatus = task.status === 'completed' ? 'pending' : 'completed';
    const previousCompletedCount = tasks.filter((t) => t.status === 'completed').length;

    await dataService.updateTask(
      userId,
      task.id,
      {
        status: nextStatus,
        completed_at: nextStatus === 'completed' ? new Date().toISOString() : null,
      },
      isDemo
    );
    invalidateAll();

    if (nextStatus === 'completed') {
      if (previousCompletedCount === 0) {
        triggerMilestone({
          title: 'First Quest Completed',
          subtitle: 'You earned your first System XP. Keep building momentum.',
        });
      }
      pushNotification({
        kind: 'quest_completed',
        title: 'Quest Completed',
        message: task.title,
        actionLabel: 'Undo',
        onAction: () => {
          void dataService
            .updateTask(userId, task.id, { status: 'pending', completed_at: null }, isDemo)
            .then(invalidateAll);
        },
      });
    }
  };

  const handleDelete = async (task: Task) => {
    if (!userId) return;
    await dataService.deleteTask(userId, task.id, isDemo);
    invalidateAll();
    pushNotification({
      kind: 'info',
      title: 'Quest Deleted',
      message: task.title,
    });
  };

  const filteredTasks = useMemo(() => {
    const now = Date.now();
    const priorityRank: Record<TaskPriority, number> = { critical: 0, high: 1, normal: 2, low: 3 };
    return tasks
      .filter((t) => {
        if (statusFilter === 'active') return t.status === 'pending' || t.status === 'in_progress';
        if (statusFilter === 'completed') return t.status === 'completed';
        if (statusFilter === 'overdue') {
          return (
            (t.status === 'pending' || t.status === 'in_progress') &&
            Boolean(t.due_at) &&
            new Date(t.due_at!).getTime() < now
          );
        }
        return true;
      })
      .filter(
        (t) =>
          !search.trim() ||
          t.title.toLowerCase().includes(search.toLowerCase()) ||
          t.category.toLowerCase().includes(search.toLowerCase())
      )
      .sort((a, b) => {
        if (sortBy === 'priority') return priorityRank[a.priority] - priorityRank[b.priority];
        if (sortBy === 'due') {
          return (a.due_at || '9999').localeCompare(b.due_at || '9999');
        }
        return b.created_at.localeCompare(a.created_at);
      });
  }, [tasks, statusFilter, search, sortBy]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl text-[#F5F3FF]">QUEST CENTER</h1>
          <p className="text-xs text-[#A5A0B8] mt-0.5">
            Organize, prioritize, and complete your daily missions.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" /> New Quest
        </Button>
      </div>

      {/* Filters & Controls */}
      <div className="system-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(['active', 'overdue', 'completed', 'all'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setStatusFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-data capitalize cursor-pointer ${
                statusFilter === f
                  ? 'bg-[#9B72FF] text-[#090914] font-semibold'
                  : 'bg-[#090914]/70 text-[#A5A0B8] hover:text-[#F5F3FF]'
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-[#716B86] absolute left-3 top-2.5" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search quests..."
              aria-label="Search quests"
              className="h-8 rounded-lg border border-[#9B72FF]/25 bg-[#090914] pl-8 pr-3 text-xs text-[#F5F3FF] focus:border-[#35D9F5] focus:outline-none"
            />
          </div>

          <select
            aria-label="Sort quests"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'created' | 'due' | 'priority')}
            className="h-8 rounded-lg border border-[#9B72FF]/25 bg-[#090914] px-2.5 text-xs text-[#F5F3FF]"
          >
            <option value="created">Newest</option>
            <option value="priority">Priority</option>
            <option value="due">Due Date</option>
          </select>

          <div className="inline-flex rounded-lg border border-white/10 bg-[#090914] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`px-2.5 py-1 text-xs rounded-md cursor-pointer ${
                viewMode === 'list' ? 'bg-[#1B1930] text-[#35D9F5]' : 'text-[#A5A0B8]'
              }`}
            >
              List
            </button>
            <button
              type="button"
              onClick={() => setViewMode('board')}
              className={`px-2.5 py-1 text-xs rounded-md cursor-pointer ${
                viewMode === 'board' ? 'bg-[#1B1930] text-[#35D9F5]' : 'text-[#A5A0B8]'
              }`}
            >
              Board
            </button>
          </div>
        </div>
      </div>

      {/* Task Views */}
      {filteredTasks.length === 0 ? (
        <div className="system-panel rounded-2xl p-10 text-center space-y-3">
          <p className="font-display text-sm text-[#F5F3FF]">No Quests Found</p>
          <p className="text-xs text-[#A5A0B8]">
            Create a new quest or adjust your active filters.
          </p>
          <Button size="sm" onClick={openCreate}>
            <Plus className="h-3.5 w-3.5" /> Create Quest
          </Button>
        </div>
      ) : viewMode === 'list' ? (
        <ul className="space-y-2.5">
          {filteredTasks.map((task) => (
            <li
              key={task.id}
              className="system-panel rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-start gap-3 min-w-0">
                <button
                  type="button"
                  aria-label={task.status === 'completed' ? `Reopen ${task.title}` : `Complete ${task.title}`}
                  onClick={() => void toggleComplete(task)}
                  className="mt-0.5 text-[#9B72FF] hover:text-[#35D9F5] cursor-pointer shrink-0"
                >
                  {task.status === 'completed' ? (
                    <CheckCircle2 className="h-5 w-5 text-[#34D399]" />
                  ) : (
                    <Circle className="h-5 w-5" />
                  )}
                </button>
                <div className="min-w-0">
                  <p
                    className={`text-sm font-medium ${
                      task.status === 'completed' ? 'line-through text-[#716B86]' : 'text-[#F5F3FF]'
                    }`}
                  >
                    {task.title}
                  </p>
                  {task.description && (
                    <p className="text-xs text-[#A5A0B8] mt-0.5 line-clamp-2">{task.description}</p>
                  )}
                  <div className="flex flex-wrap items-center gap-2 mt-2 text-[11px] font-data text-[#716B86]">
                    <span className="rounded bg-[#1B1930] px-2 py-0.5 text-[#A5A0B8]">{task.category}</span>
                    <span>Priority: {task.priority}</span>
                    {task.due_at && <span>Due: {formatInTimezone(task.due_at, tz)}</span>}
                    {task.recurring_rule && <span className="text-[#35D9F5]">Repeats: {task.recurring_rule}</span>}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 self-end sm:self-center">
                {task.status === 'completed' && (
                  <Button size="sm" variant="ghost" onClick={() => void toggleComplete(task)} aria-label="Reopen quest">
                    <RotateCcw className="h-3.5 w-3.5" />
                  </Button>
                )}
                <Button size="sm" variant="ghost" onClick={() => openEdit(task)} aria-label="Edit quest">
                  <Edit3 className="h-3.5 w-3.5" />
                </Button>
                <Button size="sm" variant="ghost" onClick={() => void handleDelete(task)} aria-label="Delete quest">
                  <Trash2 className="h-3.5 w-3.5 text-[#F87171]" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {(['pending', 'in_progress', 'completed'] as const).map((col) => {
            const colTasks = filteredTasks.filter((t) => t.status === col);
            return (
              <div key={col} className="system-panel rounded-2xl p-4 space-y-3">
                <p className="font-display text-xs uppercase tracking-wider text-[#35D9F5]">
                  {col.replace('_', ' ')} ({colTasks.length})
                </p>
                <div className="space-y-2.5">
                  {colTasks.map((t) => (
                    <div key={t.id} className="rounded-xl border border-white/10 bg-[#090914]/70 p-3 space-y-2">
                      <p className="text-sm text-[#F5F3FF]">{t.title}</p>
                      <div className="flex items-center justify-between text-[11px] font-data text-[#716B86]">
                        <span>{t.priority}</span>
                        <button
                          type="button"
                          onClick={() => void toggleComplete(t)}
                          className="text-[#35D9F5] hover:underline cursor-pointer"
                        >
                          {t.status === 'completed' ? 'Reopen' : 'Complete'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent title={editingTask ? 'Edit Quest' : 'Create New Quest'}>
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label htmlFor="q-title" className="block text-xs font-data text-[#A5A0B8] mb-1">
                Quest Title *
              </label>
              <input
                id="q-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full h-10 rounded-xl border border-[#9B72FF]/25 bg-[#090914] px-3 text-sm text-[#F5F3FF]"
              />
            </div>

            <div>
              <label htmlFor="q-desc" className="block text-xs font-data text-[#A5A0B8] mb-1">
                Description
              </label>
              <textarea
                id="q-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-xl border border-[#9B72FF]/25 bg-[#090914] p-3 text-sm text-[#F5F3FF]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="q-priority" className="block text-xs font-data text-[#A5A0B8] mb-1">
                  Priority
                </label>
                <select
                  id="q-priority"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as TaskPriority)}
                  className="w-full h-10 rounded-xl border border-[#9B72FF]/25 bg-[#090914] px-3 text-sm text-[#F5F3FF]"
                >
                  <option value="critical">Critical</option>
                  <option value="high">High</option>
                  <option value="normal">Normal</option>
                  <option value="low">Low</option>
                </select>
              </div>
              <div>
                <label htmlFor="q-cat" className="block text-xs font-data text-[#A5A0B8] mb-1">
                  Category
                </label>
                <input
                  id="q-cat"
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full h-10 rounded-xl border border-[#9B72FF]/25 bg-[#090914] px-3 text-sm text-[#F5F3FF]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="q-due" className="block text-xs font-data text-[#A5A0B8] mb-1">
                  Due Date &amp; Time
                </label>
                <input
                  id="q-due"
                  type="datetime-local"
                  value={dueAt}
                  onChange={(e) => setDueAt(e.target.value)}
                  className="w-full h-10 rounded-xl border border-[#9B72FF]/25 bg-[#090914] px-3 text-sm text-[#F5F3FF]"
                />
              </div>
              <div>
                <label htmlFor="q-rec" className="block text-xs font-data text-[#A5A0B8] mb-1">
                  Recurring
                </label>
                <select
                  id="q-rec"
                  value={recurringRule}
                  onChange={(e) => setRecurringRule(e.target.value)}
                  className="w-full h-10 rounded-xl border border-[#9B72FF]/25 bg-[#090914] px-3 text-sm text-[#F5F3FF]"
                >
                  <option value="">One-time</option>
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={saving}>
                {editingTask ? 'Save Changes' : 'Accept Quest'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
