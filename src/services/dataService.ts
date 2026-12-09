import { supabase } from '@/lib/supabase';
import { getDeviceTimezone } from '@/lib/utils';
import type {
  AssistantMessage,
  ExamProfile,
  Goal,
  GoalMilestone,
  Note,
  Profile,
  Reminder,
  StudySession,
  Subject,
  Task,
  Topic,
} from '@/types/database';

const DEMO_STORAGE_KEY = 'system-demo-dataset-v1';

interface DemoDataset {
  profile: Profile;
  tasks: Task[];
  goals: Goal[];
  reminders: Reminder[];
  notes: Note[];
  examProfile: ExamProfile | null;
  subjects: Subject[];
  topics: Topic[];
  studySessions: StudySession[];
  messages: AssistantMessage[];
}

function createInitialDemoDataset(): DemoDataset {
  const tz = getDeviceTimezone();
  const now = new Date();
  const inTwoHours = new Date(now.getTime() + 2 * 3600_000).toISOString();
  const tomorrow = new Date(now.getTime() + 24 * 3600_000).toISOString();
  const examDate = new Date(now.getTime() + 21 * 24 * 3600_000).toISOString().slice(0, 10);
  const userId = 'demo-user';

  return {
    profile: {
      id: userId,
      display_name: 'Demo Operator',
      timezone: tz,
      selected_mode: 'upgrade',
      onboarding_completed: true,
      daily_routine: '08:00 Deep Work • 14:00 Review • 20:00 Planning',
      notification_enabled: false,
      voice_enabled: true,
      tts_enabled: false,
      sound_effects_enabled: false,
      reduced_motion: false,
      ai_style: 'balanced',
      created_at: now.toISOString(),
      updated_at: now.toISOString(),
    },
    tasks: [
      {
        id: 'demo-task-1',
        user_id: userId,
        title: 'Finalize system architecture brief',
        description: 'Review security boundaries and API contracts before deployment.',
        priority: 'critical',
        status: 'in_progress',
        category: 'Engineering',
        tags: ['architecture', 'core'],
        subtasks: [
          { id: 'st-1', title: 'Audit RLS policies', completed: true },
          { id: 'st-2', title: 'Verify environment template', completed: false },
        ],
        due_at: inTwoHours,
        timezone: tz,
        recurring_rule: null,
        completed_at: null,
        created_at: now.toISOString(),
        updated_at: now.toISOString(),
      },
      {
        id: 'demo-task-2',
        user_id: userId,
        title: 'Complete weekly review & inbox triage',
        description: 'Archive completed quests and schedule next week priorities.',
        priority: 'high',
        status: 'pending',
        category: 'Productivity',
        tags: ['weekly'],
        subtasks: [],
        due_at: tomorrow,
        timezone: tz,
        recurring_rule: 'weekly',
        completed_at: null,
        created_at: now.toISOString(),
        updated_at: now.toISOString(),
      },
    ],
    goals: [
      {
        id: 'demo-goal-1',
        user_id: userId,
        title: 'Ship Production Productivity System',
        description: 'Complete full-stack build, test coverage, and Vercel deployment.',
        target_date: examDate,
        status: 'active',
        progress: 50,
        created_at: now.toISOString(),
        updated_at: now.toISOString(),
        milestones: [
          {
            id: 'demo-ms-1',
            goal_id: 'demo-goal-1',
            user_id: userId,
            title: 'Database schema & RLS policies',
            completed: true,
            completed_at: now.toISOString(),
            due_date: null,
            sort_order: 0,
            created_at: now.toISOString(),
          },
          {
            id: 'demo-ms-2',
            goal_id: 'demo-goal-1',
            user_id: userId,
            title: 'End-to-end test verification',
            completed: false,
            completed_at: null,
            due_date: examDate,
            sort_order: 1,
            created_at: now.toISOString(),
          },
        ],
      },
    ],
    reminders: [
      {
        id: 'demo-rem-1',
        user_id: userId,
        task_id: 'demo-task-1',
        title: 'Architecture Review Checkpoint',
        message: 'Check pending subtasks for the architecture brief.',
        scheduled_at: inTwoHours,
        timezone: tz,
        status: 'pending',
        recurrence_rule: null,
        retry_count: 0,
        last_error: null,
        delivered_at: null,
        created_at: now.toISOString(),
      },
    ],
    notes: [
      {
        id: 'demo-note-1',
        user_id: userId,
        title: 'Demo Mode Notice',
        content:
          'You are viewing an explicitly labelled local Demo Mode. Connect your Supabase & Gemini keys in .env.local to persist to PostgreSQL and use live AI.',
        category: 'System',
        pinned: true,
        created_at: now.toISOString(),
        updated_at: now.toISOString(),
      },
    ],
    examProfile: null,
    subjects: [],
    topics: [],
    studySessions: [],
    messages: [],
  };
}

function readDemo(): DemoDataset {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) return JSON.parse(raw) as DemoDataset;
  } catch {
    // ignore
  }
  const initial = createInitialDemoDataset();
  localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(initial));
  return initial;
}

function writeDemo(data: DemoDataset) {
  localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(data));
}

export function resetDemoDataset() {
  const initial = createInitialDemoDataset();
  writeDemo(initial);
  return initial;
}

export const dataService = {
  async getProfile(userId: string, isDemo: boolean): Promise<Profile | null> {
    if (isDemo) return readDemo().profile;
    if (!supabase) return null;
    const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
    if (error) throw error;
    return data as Profile | null;
  },

  async updateProfile(userId: string, patch: Partial<Profile>, isDemo: boolean): Promise<Profile> {
    if (isDemo) {
      const ds = readDemo();
      ds.profile = { ...ds.profile, ...patch, updated_at: new Date().toISOString() };
      writeDemo(ds);
      return ds.profile;
    }
    if (!supabase) throw new Error('Supabase is not configured.');
    const { data, error } = await supabase
      .from('profiles')
      .update(patch)
      .eq('id', userId)
      .select()
      .single();
    if (error) throw error;
    return data as Profile;
  },

  // TASKS
  async getTasks(userId: string, isDemo: boolean): Promise<Task[]> {
    if (isDemo) return readDemo().tasks;
    if (!supabase) return [];
    const { data, error } = await supabase
      .from('tasks')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data || []) as Task[];
  },

  async createTask(
    userId: string,
    payload: Partial<Task> & { title: string },
    isDemo: boolean
  ): Promise<Task> {
    if (isDemo) {
      const ds = readDemo();
      const now = new Date().toISOString();
      const task: Task = {
        id: `demo-task-${Date.now()}`,
        user_id: userId,
        title: payload.title,
        description: payload.description ?? null,
        priority: payload.priority ?? 'normal',
        status: payload.status ?? 'pending',
        category: payload.category ?? 'General',
        tags: payload.tags ?? [],
        subtasks: payload.subtasks ?? [],
        due_at: payload.due_at ?? null,
        timezone: payload.timezone ?? getDeviceTimezone(),
        recurring_rule: payload.recurring_rule ?? null,
        completed_at: null,
        created_at: now,
        updated_at: now,
      };
      ds.tasks = [task, ...ds.tasks];
      writeDemo(ds);
      return task;
    }
    if (!supabase) throw new Error('Supabase is not configured.');
    const { data, error } = await supabase
      .from('tasks')
      .insert({ ...payload, user_id: userId })
      .select()
      .single();
    if (error) throw error;
    return data as Task;
  },

  async updateTask(
    userId: string,
    taskId: string,
    patch: Partial<Task>,
    isDemo: boolean
  ): Promise<Task> {
    if (isDemo) {
      const ds = readDemo();
      const idx = ds.tasks.findIndex((t) => t.id === taskId);
      if (idx === -1) throw new Error('Task not found.');
      ds.tasks[idx] = { ...ds.tasks[idx], ...patch, updated_at: new Date().toISOString() };
      writeDemo(ds);
      return ds.tasks[idx];
    }
    if (!supabase) throw new Error('Supabase is not configured.');
    const { data, error } = await supabase
      .from('tasks')
      .update(patch)
      .eq('id', taskId)
      .eq('user_id', userId)
      .select()
      .single();
    if (error) throw error;
    return data as Task;
  },

  async deleteTask(userId: string, taskId: string, isDemo: boolean): Promise<void> {
    if (isDemo) {
      const ds = readDemo();
      ds.tasks = ds.tasks.filter((t) => t.id !== taskId);
      writeDemo(ds);
      return;
    }
    if (!supabase) throw new Error('Supabase is not configured.');
    const { error } = await supabase.from('tasks').delete().eq('id', taskId).eq('user_id', userId);
    if (error) throw error;
  },

  // GOALS & MILESTONES
  async getGoals(userId: string, isDemo: boolean): Promise<Goal[]> {
    if (isDemo) return readDemo().goals;
    if (!supabase) return [];
    const { data: goals, error } = await supabase
      .from('goals')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (error) throw error;

    const { data: milestones, error: mErr } = await supabase
      .from('goal_milestones')
      .select('*')
      .eq('user_id', userId)
      .order('sort_order', { ascending: true });
    if (mErr) throw mErr;

    const byGoal = new Map<string, GoalMilestone[]>();
    for (const m of (milestones || []) as GoalMilestone[]) {
      const list = byGoal.get(m.goal_id) || [];
      list.push(m);
      byGoal.set(m.goal_id, list);
    }

    return ((goals || []) as Goal[]).map((g) => ({
      ...g,
      milestones: byGoal.get(g.id) || [],
    }));
  },

  async createGoal(
    userId: string,
    payload: { title: string; description?: string | null; target_date?: string | null; milestones?: string[] },
    isDemo: boolean
  ): Promise<Goal> {
    if (isDemo) {
      const ds = readDemo();
      const now = new Date().toISOString();
      const goalId = `demo-goal-${Date.now()}`;
      const milestones: GoalMilestone[] = (payload.milestones || []).map((title, idx) => ({
        id: `demo-ms-${Date.now()}-${idx}`,
        goal_id: goalId,
        user_id: userId,
        title,
        completed: false,
        completed_at: null,
        due_date: null,
        sort_order: idx,
        created_at: now,
      }));
      const goal: Goal = {
        id: goalId,
        user_id: userId,
        title: payload.title,
        description: payload.description ?? null,
        target_date: payload.target_date ?? null,
        status: 'active',
        progress: 0,
        created_at: now,
        updated_at: now,
        milestones,
      };
      ds.goals = [goal, ...ds.goals];
      writeDemo(ds);
      return goal;
    }
    if (!supabase) throw new Error('Supabase is not configured.');
    const { data: goal, error } = await supabase
      .from('goals')
      .insert({
        user_id: userId,
        title: payload.title,
        description: payload.description ?? null,
        target_date: payload.target_date ?? null,
      })
      .select()
      .single();
    if (error) throw error;

    let createdMilestones: GoalMilestone[] = [];
    if (payload.milestones && payload.milestones.length > 0) {
      const rows = payload.milestones.map((title, idx) => ({
        goal_id: goal.id,
        user_id: userId,
        title,
        sort_order: idx,
      }));
      const { data: mData, error: mErr } = await supabase
        .from('goal_milestones')
        .insert(rows)
        .select();
      if (mErr) throw mErr;
      createdMilestones = (mData || []) as GoalMilestone[];
    }
    return { ...(goal as Goal), milestones: createdMilestones };
  },

  async toggleMilestone(
    userId: string,
    goalId: string,
    milestoneId: string,
    completed: boolean,
    isDemo: boolean
  ): Promise<void> {
    if (isDemo) {
      const ds = readDemo();
      const goal = ds.goals.find((g) => g.id === goalId);
      if (!goal) return;
      goal.milestones = (goal.milestones || []).map((m) =>
        m.id === milestoneId
          ? { ...m, completed, completed_at: completed ? new Date().toISOString() : null }
          : m
      );
      const total = goal.milestones.length;
      const done = goal.milestones.filter((m) => m.completed).length;
      goal.progress = total > 0 ? Math.round((done / total) * 100) : goal.progress;
      if (total > 0 && done === total) goal.status = 'completed';
      else if (goal.status === 'completed') goal.status = 'active';
      writeDemo(ds);
      return;
    }
    if (!supabase) throw new Error('Supabase is not configured.');
    const { error } = await supabase
      .from('goal_milestones')
      .update({ completed, completed_at: completed ? new Date().toISOString() : null })
      .eq('id', milestoneId)
      .eq('user_id', userId);
    if (error) throw error;

    // Recalculate real progress from saved milestones
    const { data: allMs } = await supabase
      .from('goal_milestones')
      .select('completed')
      .eq('goal_id', goalId)
      .eq('user_id', userId);
    if (allMs && allMs.length > 0) {
      const done = allMs.filter((m) => m.completed).length;
      const progress = Math.round((done / allMs.length) * 100);
      await supabase
        .from('goals')
        .update({ progress, status: done === allMs.length ? 'completed' : 'active' })
        .eq('id', goalId)
        .eq('user_id', userId);
    }
  },

  async updateGoal(userId: string, goalId: string, patch: Partial<Goal>, isDemo: boolean): Promise<void> {
    if (isDemo) {
      const ds = readDemo();
      ds.goals = ds.goals.map((g) => (g.id === goalId ? { ...g, ...patch } : g));
      writeDemo(ds);
      return;
    }
    if (!supabase) throw new Error('Supabase is not configured.');
    const { error } = await supabase.from('goals').update(patch).eq('id', goalId).eq('user_id', userId);
    if (error) throw error;
  },

  // REMINDERS
  async getReminders(userId: string, isDemo: boolean): Promise<Reminder[]> {
    if (isDemo) return readDemo().reminders;
    if (!supabase) return [];
    const { data, error } = await supabase
      .from('reminders')
      .select('*')
      .eq('user_id', userId)
      .order('scheduled_at', { ascending: true });
    if (error) throw error;
    return (data || []) as Reminder[];
  },

  async createReminder(
    userId: string,
    payload: { title: string; message?: string | null; scheduled_at: string; timezone: string; recurrence_rule?: string | null },
    isDemo: boolean
  ): Promise<Reminder> {
    if (isDemo) {
      const ds = readDemo();
      const rem: Reminder = {
        id: `demo-rem-${Date.now()}`,
        user_id: userId,
        task_id: null,
        title: payload.title,
        message: payload.message ?? null,
        scheduled_at: payload.scheduled_at,
        timezone: payload.timezone,
        status: 'pending',
        recurrence_rule: payload.recurrence_rule ?? null,
        retry_count: 0,
        last_error: null,
        delivered_at: null,
        created_at: new Date().toISOString(),
      };
      ds.reminders = [...ds.reminders, rem].sort((a, b) => a.scheduled_at.localeCompare(b.scheduled_at));
      writeDemo(ds);
      return rem;
    }
    if (!supabase) throw new Error('Supabase is not configured.');
    const { data, error } = await supabase
      .from('reminders')
      .insert({ ...payload, user_id: userId })
      .select()
      .single();
    if (error) throw error;
    return data as Reminder;
  },

  async deleteReminder(userId: string, id: string, isDemo: boolean): Promise<void> {
    if (isDemo) {
      const ds = readDemo();
      ds.reminders = ds.reminders.filter((r) => r.id !== id);
      writeDemo(ds);
      return;
    }
    if (!supabase) throw new Error('Supabase is not configured.');
    const { error } = await supabase.from('reminders').delete().eq('id', id).eq('user_id', userId);
    if (error) throw error;
  },

  // NOTES (MEMORY VAULT)
  async getNotes(userId: string, isDemo: boolean): Promise<Note[]> {
    if (isDemo) return readDemo().notes;
    if (!supabase) return [];
    const { data, error } = await supabase
      .from('notes')
      .select('*')
      .eq('user_id', userId)
      .order('pinned', { ascending: false })
      .order('updated_at', { ascending: false });
    if (error) throw error;
    return (data || []) as Note[];
  },

  async createNote(
    userId: string,
    payload: { title: string; content: string; category: string; pinned?: boolean },
    isDemo: boolean
  ): Promise<Note> {
    if (isDemo) {
      const ds = readDemo();
      const now = new Date().toISOString();
      const note: Note = {
        id: `demo-note-${Date.now()}`,
        user_id: userId,
        title: payload.title,
        content: payload.content,
        category: payload.category,
        pinned: Boolean(payload.pinned),
        created_at: now,
        updated_at: now,
      };
      ds.notes = [note, ...ds.notes];
      writeDemo(ds);
      return note;
    }
    if (!supabase) throw new Error('Supabase is not configured.');
    const { data, error } = await supabase
      .from('notes')
      .insert({ ...payload, user_id: userId })
      .select()
      .single();
    if (error) throw error;
    return data as Note;
  },

  async updateNote(userId: string, id: string, patch: Partial<Note>, isDemo: boolean): Promise<void> {
    if (isDemo) {
      const ds = readDemo();
      ds.notes = ds.notes.map((n) =>
        n.id === id ? { ...n, ...patch, updated_at: new Date().toISOString() } : n
      );
      writeDemo(ds);
      return;
    }
    if (!supabase) throw new Error('Supabase is not configured.');
    const { error } = await supabase.from('notes').update(patch).eq('id', id).eq('user_id', userId);
    if (error) throw error;
  },

  async deleteNote(userId: string, id: string, isDemo: boolean): Promise<void> {
    if (isDemo) {
      const ds = readDemo();
      ds.notes = ds.notes.filter((n) => n.id !== id);
      writeDemo(ds);
      return;
    }
    if (!supabase) throw new Error('Supabase is not configured.');
    const { error } = await supabase.from('notes').delete().eq('id', id).eq('user_id', userId);
    if (error) throw error;
  },

  // EXAM MODE
  async getExamData(userId: string, isDemo: boolean): Promise<{
    examProfile: ExamProfile | null;
    subjects: Subject[];
    topics: Topic[];
    studySessions: StudySession[];
  }> {
    if (isDemo) {
      const ds = readDemo();
      return {
        examProfile: ds.examProfile,
        subjects: ds.subjects,
        topics: ds.topics,
        studySessions: ds.studySessions,
      };
    }
    if (!supabase) {
      return { examProfile: null, subjects: [], topics: [], studySessions: [] };
    }
    const [epRes, subRes, topRes, sesRes] = await Promise.all([
      supabase.from('exam_profiles').select('*').eq('user_id', userId).maybeSingle(),
      supabase.from('subjects').select('*').eq('user_id', userId).order('priority', { ascending: true }),
      supabase.from('topics').select('*').eq('user_id', userId).order('sort_order', { ascending: true }),
      supabase
        .from('study_sessions')
        .select('*')
        .eq('user_id', userId)
        .order('scheduled_start', { ascending: true }),
    ]);
    if (epRes.error) throw epRes.error;
    if (subRes.error) throw subRes.error;
    if (topRes.error) throw topRes.error;
    if (sesRes.error) throw sesRes.error;

    return {
      examProfile: epRes.data as ExamProfile | null,
      subjects: (subRes.data || []) as Subject[],
      topics: (topRes.data || []) as Topic[],
      studySessions: (sesRes.data || []) as StudySession[],
    };
  },

  async saveExamPlan(
    userId: string,
    profilePayload: Omit<ExamProfile, 'id' | 'user_id' | 'created_at' | 'updated_at'>,
    subjectsInput: Array<{
      name: string;
      exam_date: string | null;
      priority: number;
      difficulty: 'easy' | 'medium' | 'hard';
      topics: string[];
    }>,
    sessionsBuilder: (subjects: Subject[], topics: Topic[]) => Array<Omit<StudySession, 'id' | 'user_id' | 'created_at' | 'updated_at'>>,
    isDemo: boolean
  ): Promise<void> {
    if (isDemo) {
      const ds = readDemo();
      const now = new Date().toISOString();
      const ep: ExamProfile = {
        id: `demo-ep-${Date.now()}`,
        user_id: userId,
        ...profilePayload,
        created_at: now,
        updated_at: now,
      };
      const subjects: Subject[] = [];
      const topics: Topic[] = [];
      subjectsInput.forEach((s, sIdx) => {
        const subId = `demo-sub-${Date.now()}-${sIdx}`;
        subjects.push({
          id: subId,
          user_id: userId,
          exam_profile_id: ep.id,
          name: s.name,
          exam_date: s.exam_date,
          priority: s.priority,
          difficulty: s.difficulty,
          notes: null,
          created_at: now,
        });
        s.topics.forEach((tTitle, tIdx) => {
          topics.push({
            id: `demo-top-${Date.now()}-${sIdx}-${tIdx}`,
            user_id: userId,
            subject_id: subId,
            title: tTitle,
            status: 'pending',
            difficulty: s.difficulty,
            completed_at: null,
            sort_order: tIdx,
            created_at: now,
          });
        });
      });
      const built = sessionsBuilder(subjects, topics);
      ds.examProfile = ep;
      ds.subjects = subjects;
      ds.topics = topics;
      ds.studySessions = built.map((b, idx) => ({
        ...b,
        id: `demo-ses-${Date.now()}-${idx}`,
        user_id: userId,
        created_at: now,
        updated_at: now,
      }));
      writeDemo(ds);
      return;
    }

    if (!supabase) throw new Error('Supabase is not configured.');
    const { data: ep, error: epErr } = await supabase
      .from('exam_profiles')
      .upsert({ ...profilePayload, user_id: userId }, { onConflict: 'user_id' })
      .select()
      .single();
    if (epErr) throw epErr;

    // Clear previous subjects/sessions for fresh setup
    await supabase.from('subjects').delete().eq('user_id', userId);
    await supabase.from('study_sessions').delete().eq('user_id', userId);

    const { data: createdSubjects, error: subErr } = await supabase
      .from('subjects')
      .insert(
        subjectsInput.map((s) => ({
          user_id: userId,
          exam_profile_id: ep.id,
          name: s.name,
          exam_date: s.exam_date,
          priority: s.priority,
          difficulty: s.difficulty,
        }))
      )
      .select();
    if (subErr) throw subErr;

    const subjectList = (createdSubjects || []) as Subject[];
    const topicRows: Array<{ user_id: string; subject_id: string; title: string; difficulty: string; sort_order: number }> = [];
    subjectList.forEach((sub, idx) => {
      const src = subjectsInput[idx];
      (src?.topics || []).forEach((tTitle, tIdx) => {
        topicRows.push({
          user_id: userId,
          subject_id: sub.id,
          title: tTitle,
          difficulty: sub.difficulty,
          sort_order: tIdx,
        });
      });
    });

    let topicList: Topic[] = [];
    if (topicRows.length > 0) {
      const { data: createdTopics, error: topErr } = await supabase
        .from('topics')
        .insert(topicRows)
        .select();
      if (topErr) throw topErr;
      topicList = (createdTopics || []) as Topic[];
    }

    const sessionRows = sessionsBuilder(subjectList, topicList).map((s) => ({
      ...s,
      user_id: userId,
    }));

    if (sessionRows.length > 0) {
      const { error: sesErr } = await supabase.from('study_sessions').insert(sessionRows);
      if (sesErr) throw sesErr;
    }
  },

  async updateStudySession(
    userId: string,
    sessionId: string,
    patch: Partial<StudySession>,
    isDemo: boolean
  ): Promise<void> {
    if (isDemo) {
      const ds = readDemo();
      ds.studySessions = ds.studySessions.map((s) =>
        s.id === sessionId ? { ...s, ...patch, updated_at: new Date().toISOString() } : s
      );
      writeDemo(ds);
      return;
    }
    if (!supabase) throw new Error('Supabase is not configured.');
    const { error } = await supabase
      .from('study_sessions')
      .update(patch)
      .eq('id', sessionId)
      .eq('user_id', userId);
    if (error) throw error;
  },

  async toggleTopicStatus(
    userId: string,
    topicId: string,
    status: 'pending' | 'in_progress' | 'completed',
    isDemo: boolean
  ): Promise<void> {
    const completed_at = status === 'completed' ? new Date().toISOString() : null;
    if (isDemo) {
      const ds = readDemo();
      ds.topics = ds.topics.map((t) => (t.id === topicId ? { ...t, status, completed_at } : t));
      writeDemo(ds);
      return;
    }
    if (!supabase) throw new Error('Supabase is not configured.');
    const { error } = await supabase
      .from('topics')
      .update({ status, completed_at })
      .eq('id', topicId)
      .eq('user_id', userId);
    if (error) throw error;
  },

  async exportAllUserData(userId: string, isDemo: boolean): Promise<Record<string, unknown>> {
    if (isDemo) return readDemo() as unknown as Record<string, unknown>;
    const [profile, tasks, goals, reminders, notes, exam] = await Promise.all([
      this.getProfile(userId, false),
      this.getTasks(userId, false),
      this.getGoals(userId, false),
      this.getReminders(userId, false),
      this.getNotes(userId, false),
      this.getExamData(userId, false),
    ]);
    return {
      exportedAt: new Date().toISOString(),
      profile,
      tasks,
      goals,
      reminders,
      notes,
      ...exam,
    };
  },
};
