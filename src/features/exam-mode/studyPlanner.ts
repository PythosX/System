import { addDays, formatISO, startOfDay } from 'date-fns';
import type { StudySession, Subject, Topic } from '@/types/database';

export interface PlannerSubjectInput {
  name: string;
  exam_date: string | null;
  priority: number;
  difficulty: 'easy' | 'medium' | 'hard';
  topics: string[];
}

export interface GeneratedPlanMeta {
  assumptions: string[];
  firstExamDate: string;
}

const PERIOD_HOURS: Record<'morning' | 'afternoon' | 'evening' | 'flexible', number> = {
  morning: 8,
  afternoon: 14,
  evening: 19,
  flexible: 10,
};

/**
 * Generates a balanced study plan that reserves ~20% buffer time,
 * schedules core study + revision + mock tests, and documents assumptions.
 */
export function buildStudySchedule(params: {
  daysUntilFirstExam: number;
  availableDailyMinutes: number;
  preferredPeriod: 'morning' | 'afternoon' | 'evening' | 'flexible';
  revisionPreference: 'spaced' | 'intensive' | 'balanced';
  subjects: PlannerSubjectInput[];
}): {
  meta: GeneratedPlanMeta;
  normalizedSubjects: PlannerSubjectInput[];
  buildSessions: (
    savedSubjects: Subject[],
    savedTopics: Topic[]
  ) => Array<Omit<StudySession, 'id' | 'user_id' | 'created_at' | 'updated_at'>>;
} {
  const days = Math.max(1, Math.min(365, Math.round(params.daysUntilFirstExam)));
  const firstExamDate = addDays(startOfDay(new Date()), days).toISOString().slice(0, 10);
  const assumptions: string[] = [];

  // Reserve 20% buffer so we never schedule every available minute
  const usableDailyMinutes = Math.max(30, Math.floor(params.availableDailyMinutes * 0.8));
  assumptions.push(
    `Reserved 20% daily buffer (${params.availableDailyMinutes - usableDailyMinutes} min/day) for breaks and spillover.`
  );

  const normalizedSubjects = params.subjects.map((s) => {
    const cleanedTopics = s.topics.map((t) => t.trim()).filter(Boolean);
    if (cleanedTopics.length === 0) {
      assumptions.push(
        `No syllabus provided for "${s.name}" — generated preliminary Foundations, Core Practice, and Review modules.`
      );
      return {
        ...s,
        topics: [`${s.name}: Foundations`, `${s.name}: Core Practice`, `${s.name}: Self-Assessment`],
      };
    }
    return { ...s, topics: cleanedTopics };
  });

  const baseHour = PERIOD_HOURS[params.preferredPeriod];

  const buildSessions = (savedSubjects: Subject[], savedTopics: Topic[]) => {
    const sessions: Array<Omit<StudySession, 'id' | 'user_id' | 'created_at' | 'updated_at'>> = [];
    const sessionDuration = Math.min(60, Math.max(25, Math.floor(usableDailyMinutes / 2)));
    const maxSessionsPerDay = Math.max(1, Math.floor(usableDailyMinutes / sessionDuration));

    // Order topics by subject priority (1 = highest)
    const subjectMap = new Map(savedSubjects.map((s) => [s.id, s]));
    const orderedTopics = [...savedTopics].sort((a, b) => {
      const pa = subjectMap.get(a.subject_id)?.priority ?? 3;
      const pb = subjectMap.get(b.subject_id)?.priority ?? 3;
      return pa - pb || a.sort_order - b.sort_order;
    });

    let dayOffset = 0;
    let daySlot = 0;

    for (const topic of orderedTopics) {
      const sub = subjectMap.get(topic.subject_id);
      const start = addDays(startOfDay(new Date()), dayOffset);
      start.setHours(baseHour + daySlot, 0, 0, 0);

      sessions.push({
        subject_id: topic.subject_id,
        topic_id: topic.id,
        title: `${sub?.name || 'Study'}: ${topic.title}`,
        session_type: 'study',
        scheduled_start: formatISO(start),
        duration_minutes: sessionDuration,
        status: 'planned',
        completion_notes: null,
        completed_at: null,
      });

      daySlot++;
      if (daySlot >= maxSessionsPerDay) {
        daySlot = 0;
        dayOffset = (dayOffset + 1) % days;
      }
    }

    // Add spaced revision & mock-test sessions when days >= 3
    if (days >= 3 && savedSubjects.length > 0) {
      const revDay = Math.max(1, Math.floor(days * 0.65));
      const mockDay = Math.max(1, days - 1);

      savedSubjects.slice(0, 2).forEach((sub, idx) => {
        const revDate = addDays(startOfDay(new Date()), revDay);
        revDate.setHours(baseHour + idx, 30, 0, 0);
        sessions.push({
          subject_id: sub.id,
          topic_id: null,
          title: `${sub.name}: Spaced Revision Checkpoint`,
          session_type: 'revision',
          scheduled_start: formatISO(revDate),
          duration_minutes: 40,
          status: 'planned',
          completion_notes: null,
          completed_at: null,
        });

        const mockDate = addDays(startOfDay(new Date()), mockDay);
        mockDate.setHours(baseHour + idx, 0, 0, 0);
        sessions.push({
          subject_id: sub.id,
          topic_id: null,
          title: `${sub.name}: Mock Test & Self-Assessment`,
          session_type: 'mock_test',
          scheduled_start: formatISO(mockDate),
          duration_minutes: 45,
          status: 'planned',
          completion_notes: null,
          completed_at: null,
        });
      });
    }

    return sessions.sort((a, b) => a.scheduled_start.localeCompare(b.scheduled_start));
  };

  return {
    meta: { assumptions, firstExamDate },
    normalizedSubjects,
    buildSessions,
  };
}

/**
 * Finds a balanced future slot for a missed session without overloading any day.
 */
export function proposeRescheduleForMissedSession(
  missed: StudySession,
  allSessions: StudySession[],
  availableDailyMinutes: number
): { nextStartIso: string; explanation: string } {
  const usableCap = Math.max(45, Math.floor(availableDailyMinutes * 0.85));
  const today = startOfDay(new Date());

  for (let offset = 1; offset <= 30; offset++) {
    const candidateDay = addDays(today, offset);
    const dayKey = candidateDay.toISOString().slice(0, 10);
    const dayMinutes = allSessions
      .filter((s) => s.status === 'planned' && s.scheduled_start.slice(0, 10) === dayKey)
      .reduce((sum, s) => sum + s.duration_minutes, 0);

    if (dayMinutes + missed.duration_minutes <= usableCap) {
      candidateDay.setHours(18, 0, 0, 0);
      return {
        nextStartIso: formatISO(candidateDay),
        explanation: `Moved "${missed.title}" to ${dayKey} (${dayMinutes + missed.duration_minutes}/${usableCap} min capacity) to avoid overloading tomorrow.`,
      };
    }
  }

  const fallback = addDays(today, 1);
  fallback.setHours(19, 0, 0, 0);
  return {
    nextStartIso: formatISO(fallback),
    explanation: `Scheduled "${missed.title}" for tomorrow evening as all near-term days are near capacity.`,
  };
}
