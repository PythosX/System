import { useEffect, useMemo, useState } from 'react';
import { differenceInCalendarDays } from 'date-fns';
import {
  AlertTriangle,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Circle,
  Pause,
  Play,
  Plus,
  RotateCcw,
  SkipForward,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useSystemQueries } from '@/hooks/useSystemData';
import { useSystemStore } from '@/store/useSystemStore';
import { dataService } from '@/services/dataService';
import { formatInTimezone } from '@/lib/utils';
import { buildStudySchedule, proposeRescheduleForMissedSession } from '@/features/exam-mode/studyPlanner';
import { Button } from '@/components/ui/Button';
import type { StudySession } from '@/types/database';

interface SubjectDraft {
  name: string;
  examDate: string;
  difficulty: 'easy' | 'medium' | 'hard';
  priority: number;
  topicsText: string;
}

export function TrainingRoomPage() {
  const { userId, isDemo } = useAuth();
  const { profileQuery, examQuery, invalidateAll } = useSystemQueries();
  const pushNotification = useSystemStore((s) => s.pushNotification);
  const triggerMilestone = useSystemStore((s) => s.triggerMilestone);

  const tz = profileQuery.data?.timezone || 'UTC';
  const examData = examQuery.data;
  const examProfile = examData?.examProfile ?? null;
  const subjects = examData?.subjects ?? [];
  const topics = examData?.topics ?? [];
  const sessions = examData?.studySessions ?? [];

  // Onboarding state
  const [showSetup, setShowSetup] = useState(false);
  const [daysRemaining, setDaysRemaining] = useState(21);
  const [dailyMinutes, setDailyMinutes] = useState(180);
  const [preferredPeriod, setPreferredPeriod] = useState<'morning' | 'afternoon' | 'evening' | 'flexible'>('evening');
  const [revisionPref, setRevisionPref] = useState<'spaced' | 'intensive' | 'balanced'>('spaced');
  const [subjectDrafts, setSubjectDrafts] = useState<SubjectDraft[]>([
    { name: '', examDate: '', difficulty: 'medium', priority: 1, topicsText: '' },
  ]);
  const [generating, setGenerating] = useState(false);

  // Study Timer state
  const [activeSession, setActiveSession] = useState<StudySession | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    if (!timerRunning || secondsLeft <= 0) return;
    const id = window.setInterval(() => {
      setSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, secondsLeft]);

  const startSessionTimer = (session: StudySession) => {
    setActiveSession(session);
    setSecondsLeft(session.duration_minutes * 60);
    setTimerRunning(true);
    if (userId && session.status === 'planned') {
      void dataService.updateStudySession(userId, session.id, { status: 'in_progress' }, isDemo).then(invalidateAll);
    }
  };

  const finishSession = async (session: StudySession) => {
    if (!userId) return;
    setTimerRunning(false);
    setActiveSession(null);
    await dataService.updateStudySession(
      userId,
      session.id,
      { status: 'completed', completed_at: new Date().toISOString() },
      isDemo
    );
    if (session.topic_id) {
      await dataService.toggleTopicStatus(userId, session.topic_id, 'completed', isDemo);
    }
    invalidateAll();
    pushNotification({
      kind: 'study_completed',
      title: 'Study Mission Completed',
      message: session.title,
    });
    const remainingPlanned = sessions.filter((s) => s.id !== session.id && s.status === 'planned').length;
    if (remainingPlanned === 0 && sessions.length > 0) {
      triggerMilestone({
        title: 'Study Plan Completed',
        subtitle: 'Every planned study mission in this cycle is complete.',
      });
    }
  };

  const skipSession = async (session: StudySession) => {
    if (!userId) return;
    if (activeSession?.id === session.id) {
      setTimerRunning(false);
      setActiveSession(null);
    }
    await dataService.updateStudySession(userId, session.id, { status: 'skipped' }, isDemo);
    invalidateAll();
  };

  // Detect missed sessions (planned in the past)
  const missedSessions = useMemo(() => {
    const now = Date.now();
    return sessions.filter(
      (s) => s.status === 'missed' || (s.status === 'planned' && new Date(s.scheduled_start).getTime() < now - 3600_000)
    );
  }, [sessions]);

  const handleReschedule = async (session: StudySession) => {
    if (!userId || !examProfile) return;
    const proposal = proposeRescheduleForMissedSession(
      session,
      sessions,
      examProfile.available_daily_minutes
    );
    await dataService.updateStudySession(
      userId,
      session.id,
      { status: 'planned', scheduled_start: proposal.nextStartIso },
      isDemo
    );
    invalidateAll();
    pushNotification({
      kind: 'study_updated',
      title: 'Adaptive Plan Updated',
      message: proposal.explanation,
    });
  };

  const handleGeneratePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    const validSubjects = subjectDrafts.filter((s) => s.name.trim());
    if (validSubjects.length === 0) return;

    setGenerating(true);
    try {
      const plan = buildStudySchedule({
        daysUntilFirstExam: daysRemaining,
        availableDailyMinutes: dailyMinutes,
        preferredPeriod,
        revisionPreference: revisionPref,
        subjects: validSubjects.map((s) => ({
          name: s.name.trim(),
          exam_date: s.examDate || null,
          priority: s.priority,
          difficulty: s.difficulty,
          topics: s.topicsText.split('\n').map((t) => t.trim()).filter(Boolean),
        })),
      });

      await dataService.saveExamPlan(
        userId,
        {
          first_exam_date: plan.meta.firstExamDate,
          available_daily_minutes: dailyMinutes,
          preferred_period: preferredPeriod,
          revision_preference: revisionPref,
          timezone: tz,
          assumptions: plan.meta.assumptions,
        },
        plan.normalizedSubjects,
        plan.buildSessions,
        isDemo
      );

      setShowSetup(false);
      invalidateAll();
      pushNotification({
        kind: 'study_updated',
        title: 'Study Plan Generated',
        message: `Created balanced schedule across ${validSubjects.length} subject(s).`,
      });
    } finally {
      setGenerating(false);
    }
  };

  if (!examProfile || showSetup) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-badge text-[10px] tracking-[0.22em] text-[#35D9F5] uppercase">
              Exam Mode Calibration
            </p>
            <h1 className="font-display text-2xl text-[#F5F3FF] mt-1">
              TRAINING ROOM SETUP
            </h1>
          </div>
          {examProfile && (
            <Button variant="ghost" onClick={() => setShowSetup(false)}>
              Back to Training Room
            </Button>
          )}
        </div>

        <form onSubmit={handleGeneratePlan} className="system-panel-elevated rounded-2xl p-6 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label htmlFor="ex-days" className="block text-xs font-data text-[#A5A0B8] mb-1">
                Days Until First Exam *
              </label>
              <input
                id="ex-days"
                type="number"
                min={1}
                max={365}
                required
                value={daysRemaining}
                onChange={(e) => setDaysRemaining(Number(e.target.value))}
                className="w-full h-10 rounded-xl border border-[#35D9F5]/30 bg-[#090914] px-3 text-sm text-[#F5F3FF]"
              />
            </div>

            <div>
              <label htmlFor="ex-mins" className="block text-xs font-data text-[#A5A0B8] mb-1">
                Daily Study Minutes
              </label>
              <input
                id="ex-mins"
                type="number"
                min={30}
                max={720}
                value={dailyMinutes}
                onChange={(e) => setDailyMinutes(Number(e.target.value))}
                className="w-full h-10 rounded-xl border border-[#35D9F5]/30 bg-[#090914] px-3 text-sm text-[#F5F3FF]"
              />
            </div>

            <div>
              <label htmlFor="ex-period" className="block text-xs font-data text-[#A5A0B8] mb-1">
                Preferred Period
              </label>
              <select
                id="ex-period"
                value={preferredPeriod}
                onChange={(e) => setPreferredPeriod(e.target.value as typeof preferredPeriod)}
                className="w-full h-10 rounded-xl border border-[#35D9F5]/30 bg-[#090914] px-3 text-sm text-[#F5F3FF]"
              >
                <option value="morning">Morning</option>
                <option value="afternoon">Afternoon</option>
                <option value="evening">Evening</option>
                <option value="flexible">Flexible</option>
              </select>
            </div>

            <div>
              <label htmlFor="ex-rev" className="block text-xs font-data text-[#A5A0B8] mb-1">
                Revision Style
              </label>
              <select
                id="ex-rev"
                value={revisionPref}
                onChange={(e) => setRevisionPref(e.target.value as typeof revisionPref)}
                className="w-full h-10 rounded-xl border border-[#35D9F5]/30 bg-[#090914] px-3 text-sm text-[#F5F3FF]"
              >
                <option value="spaced">Spaced</option>
                <option value="balanced">Balanced</option>
                <option value="intensive">Intensive</option>
              </select>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="font-display text-xs uppercase tracking-wider text-[#35D9F5]">
                Subjects &amp; Optional Syllabus Topics
              </p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  setSubjectDrafts((prev) => [
                    ...prev,
                    { name: '', examDate: '', difficulty: 'medium', priority: prev.length + 1, topicsText: '' },
                  ])
                }
              >
                <Plus className="h-3.5 w-3.5" /> Add Subject
              </Button>
            </div>

            {subjectDrafts.map((sub, idx) => (
              <div key={idx} className="rounded-xl border border-white/10 bg-[#090914]/70 p-4 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-data text-[#A5A0B8] mb-1">
                      Subject Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={sub.name}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSubjectDrafts((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, name: val } : item))
                        );
                      }}
                      placeholder="e.g., Mathematics"
                      className="w-full h-9 rounded-lg border border-white/15 bg-[#141426] px-3 text-xs text-[#F5F3FF]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-data text-[#A5A0B8] mb-1">
                      Exam Date (Optional)
                    </label>
                    <input
                      type="date"
                      value={sub.examDate}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSubjectDrafts((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, examDate: val } : item))
                        );
                      }}
                      className="w-full h-9 rounded-lg border border-white/15 bg-[#141426] px-3 text-xs text-[#F5F3FF]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-data text-[#A5A0B8] mb-1">
                      Difficulty
                    </label>
                    <select
                      value={sub.difficulty}
                      onChange={(e) => {
                        const val = e.target.value as 'easy' | 'medium' | 'hard';
                        setSubjectDrafts((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, difficulty: val } : item))
                        );
                      }}
                      className="w-full h-9 rounded-lg border border-white/15 bg-[#141426] px-3 text-xs text-[#F5F3FF]"
                    >
                      <option value="easy">Easy</option>
                      <option value="medium">Medium</option>
                      <option value="hard">Hard</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-data text-[#A5A0B8] mb-1">
                    Syllabus Topics (one per line — leave blank for preliminary modules)
                  </label>
                  <textarea
                    rows={3}
                    value={sub.topicsText}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSubjectDrafts((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, topicsText: val } : item))
                      );
                    }}
                    placeholder={'Linear Algebra\nCalculus Integration\nProbability'}
                    className="w-full rounded-lg border border-white/15 bg-[#141426] p-2.5 text-xs text-[#F5F3FF]"
                  />
                </div>
              </div>
            ))}
          </div>

          <Button type="submit" variant="cyan" loading={generating} className="w-full">
            Generate Balanced Study Plan
          </Button>
        </form>
      </div>
    );
  }

  const daysLeft = Math.max(0, differenceInCalendarDays(new Date(examProfile.first_exam_date), new Date()));
  const completedTopics = topics.filter((t) => t.status === 'completed').length;
  const overallProgress = topics.length > 0 ? Math.round((completedTopics / topics.length) * 100) : 0;

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl text-[#F5F3FF]">TRAINING ROOM</h1>
          <p className="text-xs text-[#A5A0B8] mt-0.5">
            First Exam: {examProfile.first_exam_date} • {examProfile.available_daily_minutes} min/day capacity
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => setShowSetup(true)}>
          Reconfigure Study Plan
        </Button>
      </div>

      {/* Countdown + Progress Banner */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="system-panel-elevated rounded-2xl p-5">
          <p className="font-data text-xs text-[#35D9F5] uppercase">First Exam Countdown</p>
          <p className="font-display text-3xl text-[#F5F3FF] mt-2">{daysLeft} Days</p>
          <p className="text-[11px] text-[#716B86] mt-1">{examProfile.first_exam_date}</p>
        </div>

        <div className="system-panel rounded-2xl p-5">
          <p className="font-data text-xs text-[#A5A0B8] uppercase">Overall Topic Mastery</p>
          <p className="font-display text-3xl text-[#9B72FF] mt-2">{overallProgress}%</p>
          <p className="text-[11px] text-[#716B86] mt-1">
            {completedTopics} of {topics.length} topics completed
          </p>
        </div>

        <div className="system-panel rounded-2xl p-5">
          <p className="font-data text-xs text-[#A5A0B8] uppercase">Study Missions</p>
          <p className="font-display text-3xl text-[#34D399] mt-2">
            {sessions.filter((s) => s.status === 'completed').length} / {sessions.length}
          </p>
          <p className="text-[11px] text-[#716B86] mt-1">Completed sessions</p>
        </div>
      </div>

      {/* Planner Assumptions Notice */}
      {examProfile.assumptions.length > 0 && (
        <div className="rounded-xl border border-[#35D9F5]/25 bg-[#141426]/80 p-3.5 text-xs text-[#A5A0B8] space-y-1">
          <p className="font-data text-[#35D9F5] uppercase text-[11px]">Planner Assumptions</p>
          {examProfile.assumptions.map((a, i) => (
            <p key={i}>• {a}</p>
          ))}
        </div>
      )}

      {/* Adaptive Missed-Session Alert */}
      {missedSessions.length > 0 && (
        <div className="rounded-2xl border border-[#FBBF24]/40 bg-[#FBBF24]/10 p-4 space-y-3">
          <div className="flex items-center gap-2 text-[#FBBF24] font-display text-xs uppercase">
            <AlertTriangle className="h-4 w-4" />
            <span>{missedSessions.length} Missed Study Mission(s) Detected</span>
          </div>
          <div className="space-y-2">
            {missedSessions.slice(0, 3).map((m) => (
              <div key={m.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#090914]/70 p-3">
                <div>
                  <p className="text-xs text-[#F5F3FF]">{m.title}</p>
                  <p className="text-[11px] font-data text-[#A5A0B8]">
                    Originally scheduled: {formatInTimezone(m.scheduled_start, tz)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button size="sm" variant="cyan" onClick={() => void handleReschedule(m)}>
                    <RotateCcw className="h-3.5 w-3.5" /> Reschedule Safely
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => void skipSession(m)}>
                    Skip
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Active Study Timer */}
      {activeSession && (
        <div className="system-panel-elevated rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 border-[#35D9F5]/40">
          <div>
            <p className="font-badge text-[10px] tracking-[0.2em] text-[#35D9F5] uppercase">
              Active Study Timer
            </p>
            <p className="font-heading text-lg text-[#F5F3FF] mt-0.5">{activeSession.title}</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-display text-2xl text-[#35D9F5]">
              {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
            </span>
            <Button size="sm" variant="outline" onClick={() => setTimerRunning((r) => !r)}>
              {timerRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {timerRunning ? 'Pause' : 'Resume'}
            </Button>
            <Button size="sm" variant="cyan" onClick={() => void finishSession(activeSession)}>
              Finish Mission
            </Button>
          </div>
        </div>
      )}

      {/* Missions & Subjects */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 system-panel rounded-2xl p-5 space-y-4">
          <h2 className="font-display text-sm text-[#F5F3FF] flex items-center gap-2">
            <CalendarClock className="h-4 w-4 text-[#35D9F5]" />
            <span>STUDY MISSIONS</span>
          </h2>
          <ul className="space-y-2.5 max-h-[460px] overflow-y-auto">
            {sessions.map((s) => (
              <li
                key={s.id}
                className="rounded-xl border border-white/10 bg-[#090914]/65 p-3.5 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-[#1B1930] px-2 py-0.5 font-data text-[10px] uppercase text-[#35D9F5]">
                      {s.session_type.replace('_', ' ')}
                    </span>
                    <span className="font-data text-[11px] text-[#716B86]">{s.duration_minutes}m</span>
                    <span className="font-data text-[11px] text-[#A5A0B8] uppercase">{s.status}</span>
                  </div>
                  <p className="text-sm text-[#F5F3FF] mt-1">{s.title}</p>
                  <p className="text-[11px] font-data text-[#716B86]">
                    {formatInTimezone(s.scheduled_start, tz)}
                  </p>
                </div>

                {s.status !== 'completed' && s.status !== 'skipped' && (
                  <div className="flex items-center gap-1.5">
                    <Button size="sm" variant="outline" onClick={() => startSessionTimer(s)}>
                      <Play className="h-3.5 w-3.5" /> Start
                    </Button>
                    <Button size="sm" variant="cyan" onClick={() => void finishSession(s)}>
                      Complete
                    </Button>
                    <Button size="sm" variant="ghost" aria-label="Skip mission" onClick={() => void skipSession(s)}>
                      <SkipForward className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>

        <section className="lg:col-span-5 system-panel rounded-2xl p-5 space-y-4">
          <h2 className="font-display text-sm text-[#F5F3FF] flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-[#9B72FF]" />
            <span>SUBJECTS &amp; TOPICS</span>
          </h2>
          <div className="space-y-4 max-h-[460px] overflow-y-auto">
            {subjects.map((sub) => {
              const subTopics = topics.filter((t) => t.subject_id === sub.id);
              const done = subTopics.filter((t) => t.status === 'completed').length;
              const pct = subTopics.length > 0 ? Math.round((done / subTopics.length) * 100) : 0;
              return (
                <div key={sub.id} className="rounded-xl border border-white/10 bg-[#090914]/65 p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-heading text-sm font-semibold text-[#F5F3FF]">{sub.name}</h3>
                    <span className="font-data text-xs text-[#35D9F5]">{pct}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#1B1930] overflow-hidden">
                    <div className="h-full bg-[#35D9F5]" style={{ width: `${pct}%` }} />
                  </div>
                  <ul className="space-y-1 pt-1">
                    {subTopics.map((t) => (
                      <li key={t.id}>
                        <button
                          type="button"
                          onClick={() =>
                            userId &&
                            void dataService
                              .toggleTopicStatus(
                                userId,
                                t.id,
                                t.status === 'completed' ? 'pending' : 'completed',
                                isDemo
                              )
                              .then(invalidateAll)
                          }
                          className="flex w-full items-center gap-2 text-left text-xs py-1 hover:text-[#35D9F5] cursor-pointer"
                        >
                          {t.status === 'completed' ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-[#34D399] shrink-0" />
                          ) : (
                            <Circle className="h-3.5 w-3.5 text-[#716B86] shrink-0" />
                          )}
                          <span className={t.status === 'completed' ? 'line-through text-[#716B86]' : 'text-[#A5A0B8]'}>
                            {t.title}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
