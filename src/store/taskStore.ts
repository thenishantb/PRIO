import { create } from 'zustand';
import { Task, Habit, HabitLog, Notification, User, DailySchedule, MorningBriefing, TimeBlock } from '../types';

interface AppState {
  tasks: Task[];
  habits: Habit[];
  habitLogs: HabitLog[];
  notifications: Notification[];
  user: User | null;
  isLoading: boolean;
  error: string | null;

  // Actions
  fetchInitialData: () => Promise<void>;
  fetchTasks: () => Promise<void>;
  createTask: (taskData: Partial<Task>) => Promise<Task>;
  updateTask: (id: string, updates: Partial<Task>) => Promise<Task>;
  deleteTask: (id: string) => Promise<void>;
  completeTask: (id: string) => Promise<void>;
  addSubtask: (taskId: string, title: string) => Promise<void>;
  toggleSubtask: (taskId: string, subtaskId: string, isCompleted: boolean) => Promise<void>;

  // Habits
  fetchHabits: () => Promise<void>;
  createHabit: (habitData: Partial<Habit>) => Promise<Habit>;
  deleteHabit: (id: string) => Promise<void>;
  logHabit: (id: string, note?: string) => Promise<void>;

  // Notifications
  fetchNotifications: () => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;

  // Auth actions
  login: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  forgotPassword: (email: string) => Promise<{ message: string; code?: string }>;
  resetPassword: (email: string, code: string, newPassword: string) => Promise<{ message: string }>;

  // AI Orchestrations
  prioritizeTasks: () => Promise<any>;
  generateSchedule: () => Promise<DailySchedule>;
  generateBreakdown: (taskId: string) => Promise<any>;
  getMorningBriefing: () => Promise<MorningBriefing>;
  runRiskAssessment: () => Promise<any>;
  parseVoiceInput: (transcript: string) => Promise<any>;
  sendChatMessage: (message: string, context?: string) => Promise<any>;
}

const getHeaders = (extra: Record<string, string> = {}) => {
  const userId = localStorage.getItem('prio_user_id') || '';
  return {
    'x-user-id': userId,
    ...extra
  };
};

export const useAppStore = create<AppState>((set, get) => ({
  tasks: [],
  habits: [],
  habitLogs: [],
  notifications: [],
  user: null,
  isLoading: false,
  error: null,

  fetchInitialData: async () => {
    set({ isLoading: true, error: null });
    try {
      const userId = localStorage.getItem('prio_user_id') || '';
      // Load user
      const userRes = await fetch('/api/auth/me', {
        headers: getHeaders()
      });
      const userData = await userRes.json();

      if (!userData.user) {
        set({ user: null, isLoading: false });
        return;
      }

      // Load tasks
      const tasksRes = await fetch('/api/tasks', {
        headers: getHeaders()
      });
      const tasksData = await tasksRes.json();

      // Load habits
      const habitsRes = await fetch('/api/habits', {
        headers: getHeaders()
      });
      const habitsData = await habitsRes.json();

      // Load notifications
      const notificationsRes = await fetch('/api/notifications', {
        headers: getHeaders()
      });
      const notificationsData = await notificationsRes.json();

      set({
        user: userData.user || null,
        tasks: tasksData.tasks || [],
        habits: habitsData.habits || [],
        habitLogs: habitsData.logs || [],
        notifications: notificationsData.notifications || [],
        isLoading: false
      });
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
    }
  },

  fetchTasks: async () => {
    try {
      const res = await fetch('/api/tasks', {
        headers: getHeaders()
      });
      const data = await res.json();
      set({ tasks: data.tasks || [] });
    } catch (err: any) {
      set({ error: err.message });
    }
  },

  createTask: async (taskData) => {
    set({ isLoading: true });
    try {
      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: getHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(taskData)
      });
      const data = await res.json();
      set((state) => ({
        tasks: [...state.tasks, data.task],
        isLoading: false
      }));
      return data.task;
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
      throw err;
    }
  },

  updateTask: async (id, updates) => {
    try {
      const res = await fetch(`/api/tasks/${id}`, {
        method: 'PATCH',
        headers: getHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(updates)
      });
      const data = await res.json();
      set((state) => ({
        tasks: state.tasks.map((t) => (t.id === id ? data.task : t))
      }));
      return data.task;
    } catch (err: any) {
      set({ error: err.message });
      throw err;
    }
  },

  deleteTask: async (id) => {
    try {
      await fetch(`/api/tasks/${id}`, {
        method: 'DELETE',
        headers: getHeaders()
      });
      set((state) => ({
        tasks: state.tasks.filter((t) => t.id !== id)
      }));
    } catch (err: any) {
      set({ error: err.message });
    }
  },

  completeTask: async (id) => {
    try {
      const res = await fetch(`/api/tasks/${id}/complete`, {
        method: 'PATCH',
        headers: getHeaders()
      });
      const data = await res.json();
      set((state) => ({
        tasks: state.tasks.map((t) => (t.id === id ? data.task : t)),
        user: data.user || state.user
      }));
    } catch (err: any) {
      set({ error: err.message });
    }
  },

  addSubtask: async (taskId, title) => {
    try {
      const res = await fetch(`/api/tasks/${taskId}/subtasks`, {
        method: 'POST',
        headers: getHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ title })
      });
      const data = await res.json();
      set((state) => ({
        tasks: state.tasks.map((t) => (t.id === taskId ? data.task : t))
      }));
    } catch (err: any) {
      set({ error: err.message });
    }
  },

  toggleSubtask: async (taskId, subtaskId, isCompleted) => {
    try {
      const res = await fetch(`/api/tasks/${taskId}/subtasks/${subtaskId}`, {
        method: 'PATCH',
        headers: getHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ isCompleted })
      });
      const data = await res.json();
      set((state) => ({
        tasks: state.tasks.map((t) => (t.id === taskId ? data.task : t))
      }));
    } catch (err: any) {
      set({ error: err.message });
    }
  },

  fetchHabits: async () => {
    try {
      const res = await fetch('/api/habits', {
        headers: getHeaders()
      });
      const data = await res.json();
      set({ habits: data.habits || [], habitLogs: data.logs || [] });
    } catch (err: any) {
      set({ error: err.message });
    }
  },

  createHabit: async (habitData) => {
    set({ isLoading: true });
    try {
      const res = await fetch('/api/habits', {
        method: 'POST',
        headers: getHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(habitData)
      });
      const data = await res.json();
      set((state) => ({
        habits: [...state.habits, data.habit],
        isLoading: false
      }));
      return data.habit;
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
      throw err;
    }
  },

  deleteHabit: async (id) => {
    try {
      await fetch(`/api/habits/${id}`, {
        method: 'DELETE',
        headers: getHeaders()
      });
      set((state) => ({
        habits: state.habits.filter((h) => h.id !== id),
        habitLogs: state.habitLogs.filter((l) => l.habitId !== id)
      }));
    } catch (err: any) {
      set({ error: err.message });
    }
  },

  logHabit: async (id, note) => {
    try {
      const res = await fetch(`/api/habits/${id}/log`, {
        method: 'POST',
        headers: getHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ note })
      });
      const data = await res.json();
      set((state) => ({
        habits: state.habits.map((h) => (h.id === id ? data.habit : h)),
        habitLogs: [...state.habitLogs, data.log],
        user: data.user || state.user
      }));
    } catch (err: any) {
      set({ error: err.message });
    }
  },

  fetchNotifications: async () => {
    try {
      const res = await fetch('/api/notifications', {
        headers: getHeaders()
      });
      const data = await res.json();
      set({ notifications: data.notifications || [] });
    } catch (err: any) {
      set({ error: err.message });
    }
  },

  markNotificationRead: async (id) => {
    try {
      await fetch(`/api/notifications/${id}/read`, {
        method: 'PATCH',
        headers: getHeaders()
      });
      set((state) => ({
        notifications: state.notifications.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      }));
    } catch (err: any) {
      set({ error: err.message });
    }
  },

  login: async (email: string, password: string) => {
    set({ isLoading: true, error: null });
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Login failed');
      }
      if (data.user) {
        localStorage.setItem('prio_user_id', data.user.id);
        set({ user: data.user, error: null });
        // Fetch data for the logged in user
        await get().fetchInitialData();
      }
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
      throw err;
    }
  },

  signUp: async (name: string, email: string, password: string) => {
    set({ isLoading: true, error: null });
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Registration failed');
      }
      if (data.user) {
        localStorage.setItem('prio_user_id', data.user.id);
        set({ user: data.user, error: null });
        // Fetch initial data
        await get().fetchInitialData();
      }
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
      throw err;
    }
  },

  forgotPassword: async (email: string) => {
    set({ isLoading: true, error: null });
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Password recovery request failed');
      }
      set({ isLoading: false });
      return data;
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
      throw err;
    }
  },

  resetPassword: async (email: string, code: string, newPassword: string) => {
    set({ isLoading: true, error: null });
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code, password: newPassword })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Password reset failed');
      }
      set({ isLoading: false });
      return data;
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
      throw err;
    }
  },

  logout: () => {
    localStorage.removeItem('prio_user_id');
    set({
      user: null,
      tasks: [],
      habits: [],
      habitLogs: [],
      notifications: [],
      error: null
    });
  },

  prioritizeTasks: async () => {
    set({ isLoading: true });
    try {
      const res = await fetch('/api/ai/prioritize', {
        method: 'POST',
        headers: getHeaders()
      });
      const data = await res.json();
      // Refetch tasks because priorities have been updated on the backend
      const tasksRes = await fetch('/api/tasks', {
        headers: getHeaders()
      });
      const tasksData = await tasksRes.json();
      const notifsRes = await fetch('/api/notifications', {
        headers: getHeaders()
      });
      const notifsData = await notifsRes.json();

      set({
        tasks: tasksData.tasks || [],
        notifications: notifsData.notifications || [],
        isLoading: false
      });
      return data;
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
      throw err;
    }
  },

  generateSchedule: async () => {
    try {
      const res = await fetch('/api/ai/schedule', {
        method: 'POST',
        headers: getHeaders()
      });
      return await res.json();
    } catch (err: any) {
      set({ error: err.message });
      throw err;
    }
  },

  generateBreakdown: async (taskId) => {
    set({ isLoading: true });
    try {
      const res = await fetch('/api/ai/breakdown', {
        method: 'POST',
        headers: getHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ taskId })
      });
      const data = await res.json();
      // Refetch tasks because subtasks have been updated on backend
      const tasksRes = await fetch('/api/tasks', {
        headers: getHeaders()
      });
      const tasksData = await tasksRes.json();
      set({ tasks: tasksData.tasks || [], isLoading: false });
      return data;
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
      throw err;
    }
  },

  getMorningBriefing: async () => {
    try {
      const res = await fetch('/api/ai/morning-briefing', {
        headers: getHeaders()
      });
      return await res.json();
    } catch (err: any) {
      set({ error: err.message });
      throw err;
    }
  },

  runRiskAssessment: async () => {
    set({ isLoading: true });
    try {
      const res = await fetch('/api/ai/risk-assessment', {
        method: 'POST',
        headers: getHeaders()
      });
      const data = await res.json();
      // Refetch tasks & notifications because risk scores were updated and proactive warnings sent
      const tasksRes = await fetch('/api/tasks', {
        headers: getHeaders()
      });
      const tasksData = await tasksRes.json();
      const notifsRes = await fetch('/api/notifications', {
        headers: getHeaders()
      });
      const notifsData = await notifsRes.json();

      set({
        tasks: tasksData.tasks || [],
        notifications: notifsData.notifications || [],
        isLoading: false
      });
      return data;
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
      throw err;
    }
  },

  parseVoiceInput: async (transcript) => {
    try {
      const res = await fetch('/api/ai/voice', {
        method: 'POST',
        headers: getHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ transcript })
      });
      return await res.json();
    } catch (err: any) {
      set({ error: err.message });
      throw err;
    }
  },

  sendChatMessage: async (message, context = 'general') => {
    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: getHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ message, context })
      });
      const data = await res.json();
      // Sync tasks and notifications as AI chat can trigger database actions (e.g., creating tasks)
      const tasksRes = await fetch('/api/tasks', {
        headers: getHeaders()
      });
      const tasksData = await tasksRes.json();
      const habitsRes = await fetch('/api/habits', {
        headers: getHeaders()
      });
      const habitsData = await habitsRes.json();
      const notifsRes = await fetch('/api/notifications', {
        headers: getHeaders()
      });
      const notifsData = await notifsRes.json();

      set({
        tasks: tasksData.tasks || [],
        habits: habitsData.habits || [],
        habitLogs: habitsData.logs || [],
        notifications: notifsData.notifications || []
      });
      return data;
    } catch (err: any) {
      set({ error: err.message });
      throw err;
    }
  }
}));
