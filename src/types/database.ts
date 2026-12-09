export type SystemMode = 'upgrade' | 'exam';

export type TaskPriority = 'critical' | 'high' | 'normal' | 'low';
export type TaskStatus = 'pending' | 'in_progress' | 'completed' | 'archived';

export interface SubtaskItem {
  id: string;
  title: string;
  completed: boolean;
}

export interface Profile {
  id: string;
  display_name: string;
  timezone: string;
  selected_mode: SystemMode;
  onboarding_completed: boolean;
  daily_routine: string | null;
  notification_enabled: boolean;
  voice_enabled: boolean;
  tts_enabled: boolean;
  sound_effects_enabled: boolean;
  reduced_motion: boolean;
  ai_style: 'concise' | 'balanced' | 'detailed';
  created_at: string;
  updated_at: string;
}

export interface Task {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  category: string;
  tags: string[];
  subtasks: SubtaskItem[];
  due_at: string | null;
  timezone: string;
  recurring_rule: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export type GoalStatus = 'active' | 'completed' | 'archived';

export interface GoalMilestone {
  id: string;
  goal_id: string;
  user_id: string;
  title: string;
  completed: boolean;
  completed_at: string | null;
  due_date: string | null;
  sort_order: number;
  created_at: string;
}

export interface Goal {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  target_date: string | null;
  status: GoalStatus;
  progress: number;
  created_at: string;
  updated_at: string;
  milestones?: GoalMilestone[];
}

export type ReminderStatus = 'pending' | 'processing' | 'sent' | 'failed' | 'cancelled';

export interface Reminder {
  id: string;
  user_id: string;
  task_id: string | null;
  title: string;
  message: string | null;
  scheduled_at: string;
  timezone: string;
  status: ReminderStatus;
  recurrence_rule: string | null;
  retry_count: number;
  last_error: string | null;
  delivered_at: string | null;
  created_at: string;
}

export interface Note {
  id: string;
  user_id: string;
  title: string;
  content: string;
  category: string;
  pinned: boolean;
  created_at: string;
  updated_at: string;
}

export interface ExamProfile {
  id: string;
  user_id: string;
  first_exam_date: string;
  available_daily_minutes: number;
  preferred_period: 'morning' | 'afternoon' | 'evening' | 'flexible';
  revision_preference: 'spaced' | 'intensive' | 'balanced';
  timezone: string;
  assumptions: string[];
  created_at: string;
  updated_at: string;
}

export interface Subject {
  id: string;
  user_id: string;
  exam_profile_id: string;
  name: string;
  exam_date: string | null;
  priority: number;
  difficulty: 'easy' | 'medium' | 'hard';
  notes: string | null;
  created_at: string;
}

export type TopicStatus = 'pending' | 'in_progress' | 'completed';

export interface Topic {
  id: string;
  user_id: string;
  subject_id: string;
  title: string;
  status: TopicStatus;
  difficulty: 'easy' | 'medium' | 'hard';
  completed_at: string | null;
  sort_order: number;
  created_at: string;
}

export type StudySessionStatus = 'planned' | 'in_progress' | 'completed' | 'skipped' | 'missed';

export interface StudySession {
  id: string;
  user_id: string;
  subject_id: string;
  topic_id: string | null;
  title: string;
  session_type: 'study' | 'revision' | 'mock_test';
  scheduled_start: string;
  duration_minutes: number;
  status: StudySessionStatus;
  completion_notes: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AssistantMessage {
  id: string;
  conversation_id: string;
  user_id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  action_payload?: StructuredAssistantAction | null;
  created_at: string;
}

export type AssistantActionType =
  | 'create_task'
  | 'update_task'
  | 'complete_task'
  | 'delete_task'
  | 'create_reminder'
  | 'update_reminder'
  | 'create_goal'
  | 'update_goal'
  | 'save_note'
  | 'get_daily_priorities'
  | 'create_study_plan'
  | 'update_study_plan'
  | 'complete_study_session'
  | 'reschedule_study_session'
  | 'none';

export interface StructuredAssistantAction {
  type: AssistantActionType;
  requiresConfirmation: boolean;
  summary: string;
  params: Record<string, unknown>;
}
