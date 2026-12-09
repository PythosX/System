import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { SYSTEM_CONFIG } from '@/config/system';
import type { Goal, StudySession, Task } from '@/types/database';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getDeviceTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

export function formatInTimezone(iso: string | null | undefined, timeZone: string, options?: Intl.DateTimeFormatOptions): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone,
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      ...options,
    }).format(date);
  } catch {
    return date.toLocaleString();
  }
}

export interface ProgressionStats {
  totalXp: number;
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPercent: number;
  completedTasks: number;
  completedMilestones: number;
  completedStudySessions: number;
}

/**
 * Calculates RPG progression strictly from real persisted records.
 */
export function calculateProgression(
  tasks: Task[],
  goals: Goal[],
  studySessions: StudySession[]
): ProgressionStats {
  const completedTasksList = tasks.filter((t) => t.status === 'completed');
  const completedTasks = completedTasksList.length;
  const criticalTasks = completedTasksList.filter((t) => t.priority === 'critical').length;
  const completedMilestones = goals.reduce(
    (sum, g) => sum + (g.milestones?.filter((m) => m.completed).length || 0),
    0
  );
  const completedStudySessions = studySessions.filter((s) => s.status === 'completed').length;

  const { xpPerTask, xpPerCriticalTask, xpPerMilestone, xpPerStudySession, xpPerLevelBase } =
    SYSTEM_CONFIG.progression;

  const totalXp =
    (completedTasks - criticalTasks) * xpPerTask +
    criticalTasks * xpPerCriticalTask +
    completedMilestones * xpPerMilestone +
    completedStudySessions * xpPerStudySession;

  const level = Math.floor(totalXp / xpPerLevelBase) + 1;
  const currentLevelXp = totalXp % xpPerLevelBase;
  const nextLevelXp = xpPerLevelBase;
  const progressPercent = Math.min(100, Math.round((currentLevelXp / nextLevelXp) * 100));

  return {
    totalXp,
    level,
    currentLevelXp,
    nextLevelXp,
    progressPercent,
    completedTasks,
    completedMilestones,
    completedStudySessions,
  };
}
