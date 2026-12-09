import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Bell,
  BookOpen,
  CheckCircle2,
  Clock,
  Plus,
  Sparkles,
  Target,
  Zap,
} from 'lucide-react';
import { useSystemQueries } from '@/hooks/useSystemData';
import { useSystemStore } from '@/store/useSystemStore';
import { calculateProgression, formatInTimezone } from '@/lib/utils';
import { Button } from '@/components/ui/Button';

export function DashboardPage() {
  const { profileQuery, tasksQuery, goalsQuery, remindersQuery, examQuery } = useSystemQueries();
  const mode = useSystemStore((s) => s.mode);
  const setAssistantOpen = useSystemStore((s) => s.setAssistantOpen);
  const reducedMotion = useSystemStore((s) => s.reducedMotion);

  const profile = profileQuery.data;
  const tasks = tasksQuery.data || [];
  const goals = goalsQuery.data || [];
  const reminders = remindersQuery.data || [];
  const examData = examQuery.data;
  const tz = profile?.timezone || 'UTC';

  const pendingTasks = tasks.filter((t) => t.status === 'pending' || t.status === 'in_progress');
  const completedTasks = tasks.filter((t) => t.status === 'completed');
  const activeGoals = goals.filter((g) => g.status === 'active');
  const upcomingReminders = reminders.filter((r) => r.status === 'pending');

  const progression = calculateProgression(tasks, goals, examData?.studySessions || []);

  const totalTopics = examData?.topics.length || 0;
  const completedTopics = examData?.topics.filter((t) => t.status === 'completed').length || 0;
  const studyPercent = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;

  const isLoading = tasksQuery.isLoading || goalsQuery.isLoading || remindersQuery.isLoading;

  return (
    <div className="space-y-6">
      {/* System Header Banner */}
      <section className="system-panel-elevated rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <p className="font-badge text-[10px] tracking-[0.22em] text-[#35D9F5] uppercase">
            {mode === 'exam' ? 'Exam Mode Active' : 'Upgrade Mode Active'}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl text-[#F5F3FF] mt-1">
            Welcome back, {profile?.display_name || 'Operator'}
          </h1>
          <p className="text-sm text-[#A5A0B8] mt-1">
            {pendingTasks.length === 0 && upcomingReminders.length === 0
              ? 'Your slate is clear. Add a quest or ask the AI Companion to plan your day.'
              : `You have ${pendingTasks.length} active quest${pendingTasks.length === 1 ? '' : 's'} and ${upcomingReminders.length} pending reminder${upcomingReminders.length === 1 ? '' : 's'}.`}
          </p>
        </div>

        {/* Real Progression Indicator */}
        <div className="min-w-[230px] rounded-xl border border-[#9B72FF]/30 bg-[#090914]/70 p-4">
          <div className="flex items-center justify-between text-xs font-data">
            <span className="text-[#9B72FF] font-semibold">LEVEL {progression.level}</span>
            <span className="text-[#A5A0B8]">
              {progression.currentLevelXp} / {progression.nextLevelXp} XP
            </span>
          </div>
          <div className="mt-2 h-2 w-full rounded-full bg-[#1B1930] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#9B72FF] to-[#35D9F5] transition-all duration-500"
              style={{ width: `${progression.progressPercent}%` }}
            />
          </div>
          <p className="text-[11px] text-[#716B86] mt-1.5 font-data">
            Total XP: {progression.totalXp} (calculated from completed records)
          </p>
        </div>
      </section>

      {/* Real Statistics Grid */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Dashboard Statistics">
        {[
          {
            label: 'Pending Quests',
            value: pendingTasks.length,
            icon: Clock,
            color: 'text-[#9B72FF]',
            to: '/quests',
          },
          {
            label: 'Completed Quests',
            value: completedTasks.length,
            icon: CheckCircle2,
            color: 'text-[#34D399]',
            to: '/quests',
          },
          {
            label: 'Active Missions',
            value: activeGoals.length,
            icon: Target,
            color: 'text-[#F05BCB]',
            to: '/goals',
          },
          {
            label: 'Upcoming Reminders',
            value: upcomingReminders.length,
            icon: Bell,
            color: 'text-[#35D9F5]',
            to: '/chronicle',
          },
        ].map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <motion.div
              key={stat.label}
              initial={reducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
            >
              <Link
                to={stat.to}
                className="block system-panel rounded-2xl p-4 hover:border-[#35D9F5]/45 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-data text-[#A5A0B8]">{stat.label}</span>
                  <Icon className={`h-4 w-4 ${stat.color}`} />
                </div>
                <p className="font-display text-2xl text-[#F5F3FF] mt-2">
                  {isLoading ? '—' : stat.value}
                </p>
              </Link>
            </motion.div>
          );
        })}
      </section>

      {/* Quick Actions */}
      <section className="flex flex-wrap gap-2.5" aria-label="Quick Actions">
        <Link to="/quests">
          <Button size="sm">
            <Plus className="h-3.5 w-3.5" /> New Quest
          </Button>
        </Link>
        <Link to="/chronicle">
          <Button size="sm" variant="outline">
            <Bell className="h-3.5 w-3.5 text-[#35D9F5]" /> Schedule Reminder
          </Button>
        </Link>
        <Link to="/training">
          <Button size="sm" variant="outline">
            <BookOpen className="h-3.5 w-3.5 text-[#35D9F5]" /> Open Training Room
          </Button>
        </Link>
        <Button size="sm" variant="cyan" onClick={() => setAssistantOpen(true)}>
          <Sparkles className="h-3.5 w-3.5" /> Ask AI Companion
        </Button>
      </section>

      {/* Main Modules Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Today's Quests */}
        <section className="lg:col-span-7 system-panel rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm tracking-wider text-[#F5F3FF] flex items-center gap-2">
              <Zap className="h-4 w-4 text-[#9B72FF]" />
              <span>PRIORITY QUESTS</span>
            </h2>
            <Link to="/quests" className="text-xs text-[#35D9F5] hover:underline inline-flex items-center gap-1">
              View all <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          {pendingTasks.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/15 p-6 text-center text-xs text-[#A5A0B8]">
              No pending quests. Create one in Quest Center to begin earning XP.
            </div>
          ) : (
            <ul className="space-y-2.5">
              {pendingTasks.slice(0, 5).map((task) => (
                <li
                  key={task.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/8 bg-[#090914]/60 px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="text-sm text-[#F5F3FF] truncate">{task.title}</p>
                    <p className="text-[11px] font-data text-[#716B86]">
                      {task.category} • Due {formatInTimezone(task.due_at, tz)}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 font-data text-[10px] uppercase ${
                      task.priority === 'critical'
                        ? 'bg-[#F87171]/15 text-[#F87171]'
                        : task.priority === 'high'
                        ? 'bg-[#FBBF24]/15 text-[#FBBF24]'
                        : 'bg-[#9B72FF]/15 text-[#9B72FF]'
                    }`}
                  >
                    {task.priority}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Upcoming Reminders & Main Goals */}
        <div className="lg:col-span-5 space-y-6">
          <section className="system-panel rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm tracking-wider text-[#F5F3FF]">UPCOMING REMINDERS</h2>
              <Link to="/chronicle" className="text-xs text-[#35D9F5] hover:underline">
                Chronicle
              </Link>
            </div>
            {upcomingReminders.length === 0 ? (
              <p className="text-xs text-[#A5A0B8]">No upcoming reminders scheduled.</p>
            ) : (
              <ul className="space-y-2">
                {upcomingReminders.slice(0, 3).map((r) => (
                  <li key={r.id} className="rounded-xl bg-[#090914]/60 border border-white/8 p-3">
                    <p className="text-xs font-medium text-[#F5F3FF]">{r.title}</p>
                    <p className="text-[11px] font-data text-[#35D9F5] mt-0.5">
                      {formatInTimezone(r.scheduled_at, tz)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="system-panel rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm tracking-wider text-[#F5F3FF]">MAIN MISSIONS</h2>
              <Link to="/goals" className="text-xs text-[#35D9F5] hover:underline">
                Goal System
              </Link>
            </div>
            {activeGoals.length === 0 ? (
              <p className="text-xs text-[#A5A0B8]">No active goals yet.</p>
            ) : (
              <div className="space-y-3">
                {activeGoals.slice(0, 3).map((g) => (
                  <div key={g.id} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#F5F3FF] truncate">{g.title}</span>
                      <span className="font-data text-[#35D9F5]">{g.progress}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#090914] overflow-hidden">
                      <div
                        className="h-full bg-[#9B72FF] rounded-full"
                        style={{ width: `${g.progress}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {examData?.examProfile && (
            <section className="system-panel rounded-2xl p-5 space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-sm tracking-wider text-[#35D9F5]">EXAM PREPARATION</h2>
                <Link to="/training" className="text-xs text-[#35D9F5] hover:underline">
                  Training Room
                </Link>
              </div>
              <p className="text-xs text-[#A5A0B8]">
                First Exam: <span className="text-[#F5F3FF] font-data">{examData.examProfile.first_exam_date}</span>
              </p>
              <div className="flex justify-between text-xs font-data">
                <span>Topic Mastery</span>
                <span className="text-[#35D9F5]">{studyPercent}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-[#090914] overflow-hidden">
                <div className="h-full bg-[#35D9F5] rounded-full" style={{ width: `${studyPercent}%` }} />
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
