import { describe, expect, it } from 'vitest';
import { calculateProgression } from '@/lib/utils';
import {
  buildStudySchedule,
  proposeRescheduleForMissedSession,
} from '@/features/exam-mode/studyPlanner';
import type { Goal, StudySession, Subject, Task, Topic } from '@/types/database';

describe('calculateProgression', () => {
  it('calculates XP and level strictly from completed records', () => {
    const tasks: Task[] = [
      {
        id: '1',
        user_id: 'u',
        title: 'Normal done',
        description: null,
        priority: 'normal',
        status: 'completed',
        category: 'General',
        tags: [],
        subtasks: [],
        due_at: null,
        timezone: 'UTC',
        recurring_rule: null,
        completed_at: '2026-01-01T00:00:00Z',
        created_at: '2026-01-01T00:00:00Z',
        updated_at: '2026-01-01T00:00:00Z',
      },
      {
        id: '2',
        user_id: 'u',
        title: 'Critical done',
        description: null,
        priority: 'critical',
        status: 'completed',
        category: 'General',
        tags: [],
        subtasks: [],
        due_at: null,
        timezone: 'UTC',
        recurring_rule: null,
        completed_at: '2026-01-01T00:00:00Z',
        created_at: '2026-01-01T00:00:00Z',
        updated_at: '2026-01-01T00:00:00Z',
      },
      {
        id: '3',
        user_id: 'u',
        title: 'Pending ignored',
        description: null,
        priority: 'high',
        status: 'pending',
        category: 'General',
        tags: [],
        subtasks: [],
        due_at: null,
        timezone: 'UTC',
        recurring_rule: null,
        completed_at: null,
        created_at: '2026-01-01T00:00:00Z',
        updated_at: '2026-01-01T00:00:00Z',
      },
    ];

    const goals: Goal[] = [
      {
        id: 'g1',
        user_id: 'u',
        title: 'Goal',
        description: null,
        target_date: null,
        status: 'active',
        progress: 50,
        created_at: '2026-01-01T00:00:00Z',
        updated_at: '2026-01-01T00:00:00Z',
        milestones: [
          {
            id: 'm1',
            goal_id: 'g1',
            user_id: 'u',
            title: 'Done',
            completed: true,
            completed_at: '2026-01-01T00:00:00Z',
            due_date: null,
            sort_order: 0,
            created_at: '2026-01-01T00:00:00Z',
          },
        ],
      },
    ];

    const sessions: StudySession[] = [
      {
        id: 's1',
        user_id: 'u',
        subject_id: 'sub1',
        topic_id: null,
        title: 'Study',
        session_type: 'study',
        scheduled_start: '2026-01-01T10:00:00Z',
        duration_minutes: 45,
        status: 'completed',
        completion_notes: null,
        completed_at: '2026-01-01T10:45:00Z',
        created_at: '2026-01-01T00:00:00Z',
        updated_at: '2026-01-01T00:00:00Z',
      },
    ];

    const stats = calculateProgression(tasks, goals, sessions);
    // 25 (normal) + 50 (critical) + 60 (milestone) + 40 (study) = 175 XP -> Level 2
    expect(stats.totalXp).toBe(175);
    expect(stats.level).toBe(2);
    expect(stats.completedTasks).toBe(2);
  });
});

describe('studyPlanner', () => {
  it('marks assumptions when syllabus is omitted and reserves buffer time', () => {
    const plan = buildStudySchedule({
      daysUntilFirstExam: 10,
      availableDailyMinutes: 120,
      preferredPeriod: 'evening',
      revisionPreference: 'spaced',
      subjects: [{ name: 'Physics', exam_date: null, priority: 1, difficulty: 'hard', topics: [] }],
    });

    expect(plan.meta.assumptions.length).toBeGreaterThanOrEqual(2);
    expect(plan.normalizedSubjects[0].topics.length).toBe(3);

    const savedSubjects: Subject[] = [
      {
        id: 'sub-1',
        user_id: 'u',
        exam_profile_id: 'ep-1',
        name: 'Physics',
        exam_date: null,
        priority: 1,
        difficulty: 'hard',
        notes: null,
        created_at: '',
      },
    ];
    const savedTopics: Topic[] = plan.normalizedSubjects[0].topics.map((t, i) => ({
      id: `top-${i}`,
      user_id: 'u',
      subject_id: 'sub-1',
      title: t,
      status: 'pending',
      difficulty: 'hard',
      completed_at: null,
      sort_order: i,
      created_at: '',
    }));

    const sessions = plan.buildSessions(savedSubjects, savedTopics);
    expect(sessions.some((s) => s.session_type === 'revision')).toBe(true);
    expect(sessions.some((s) => s.session_type === 'mock_test')).toBe(true);
  });

  it('reschedules missed session without overloading full days', () => {
    const missed: StudySession = {
      id: 'm1',
      user_id: 'u',
      subject_id: 'sub1',
      topic_id: null,
      title: 'Missed Algebra',
      session_type: 'study',
      scheduled_start: '2026-01-01T18:00:00Z',
      duration_minutes: 45,
      status: 'missed',
      completion_notes: null,
      completed_at: null,
      created_at: '',
      updated_at: '',
    };

    const proposal = proposeRescheduleForMissedSession(missed, [missed], 120);
    expect(proposal.nextStartIso).toBeTruthy();
    expect(proposal.explanation).toContain('Missed Algebra');
  });
});
