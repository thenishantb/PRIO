export type Priority = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';

export type TaskStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'OVERDUE' | 'CANCELLED';

export type ReminderType = 'PUSH' | 'IN_APP' | 'EMAIL';

export type Frequency = 'DAILY' | 'WEEKLY' | 'MONTHLY';

export interface User {
  id: string;
  email: string;
  name: string;
  timezone: string;
  workingHoursStart: number; // 0-23
  workingHoursEnd: number;   // 0-23
  productivityScore: number; // 0-100
  createdAt: string;
}

export interface Subtask {
  id: string;
  taskId: string;
  title: string;
  isCompleted: boolean;
  order: number;
}

export interface Reminder {
  id: string;
  taskId: string;
  userId: string;
  triggerAt: string;
  type: ReminderType;
  message: string;
  sent: boolean;
}

export interface AIBreakdown {
  subtasks: {
    title: string;
    estimatedMinutes: number;
    order: number;
  }[];
  totalEstimatedMinutes: number;
  startBy: string;
  tips: string[];
}

export interface Task {
  id: string;
  userId: string;
  title: string;
  description?: string;
  category?: string; // "assignment", "meeting", "payment", "personal", "exam", etc.
  priority: Priority;
  status: TaskStatus;
  deadline?: string; // ISO String
  estimatedMinutes?: number;
  actualMinutes?: number;
  tags: string[];
  aiBreakdown?: AIBreakdown;
  aiRiskScore?: number; // 0 to 1
  completedAt?: string;
  scheduledStart?: string; // ISO String
  scheduledEnd?: string;   // ISO String
  createdAt: string;
  updatedAt: string;
  subtasks: Subtask[];
  reminders: Reminder[];
}

export interface Habit {
  id: string;
  userId: string;
  name: string;
  description?: string;
  frequency: Frequency;
  targetCount: number;
  currentStreak: number;
  longestStreak: number;
  color: string;
  icon?: string;
  createdAt: string;
}

export interface HabitLog {
  id: string;
  habitId: string;
  userId: string;
  completedAt: string;
  note?: string;
}

export interface Message {
  role: 'user' | 'model' | 'system';
  content: string;
  timestamp: string;
}

export interface AIConversation {
  id: string;
  userId: string;
  messages: Message[];
  context?: 'task_planning' | 'scheduling' | 'general';
  createdAt: string;
  updatedAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  body: string;
  type: 'deadline_warning' | 'ai_suggestion' | 'habit_reminder' | 'morning_briefing';
  isRead: boolean;
  metadata?: Record<string, any>;
  createdAt: string;
}

export interface TimeBlock {
  startTime: string; // "HH:MM"
  endTime: string;   // "HH:MM"
  type: 'task' | 'habit' | 'break' | 'event';
  itemId: string | null;
  title: string;
  note?: string;
}

export interface DailySchedule {
  schedule: TimeBlock[];
  coachingMessage: string;
}

export interface MorningBriefing {
  greeting: string;
  urgentAlert: string | null;
  topThreePriorities: string[];
  motivationalNote: string;
  estimatedFocusTime: string;
  riskWarnings: string[];
}

export interface VoiceTaskResult {
  title: string;
  category: string;
  deadline: string | null;
  priority: Priority;
  estimatedMinutes: number | null;
  description: string;
}
