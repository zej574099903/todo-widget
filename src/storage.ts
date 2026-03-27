export interface Task {
  id: string;
  title: string;
  completed: boolean;
  priority: 'high' | 'medium' | 'low' | 'none';
  category: string;
  dueDate?: number;
  aiAdvice?: string;
  repeat?: 'daily' | 'weekly';
  createdAt: number;
}

const KEY = 'widget_tasks';
const STREAK_KEY = 'widget_streak';

export interface Streak { count: number; lastDate: string; }

export const getStreak = (): Streak =>
  JSON.parse(localStorage.getItem(STREAK_KEY) || '{"count":0,"lastDate":""}');

export const updateStreak = (): Streak => {
  const today = new Date().toISOString().split('T')[0];
  const s = getStreak();
  if (s.lastDate === today) return s;
  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
  const updated = { count: s.lastDate === yesterday ? s.count + 1 : 1, lastDate: today };
  localStorage.setItem(STREAK_KEY, JSON.stringify(updated));
  return updated;
};

export const getTasks = (): Task[] => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '[]');
  } catch {
    return [];
  }
};

const saveTasks = (tasks: Task[]) => {
  localStorage.setItem(KEY, JSON.stringify(tasks));
  window.dispatchEvent(new CustomEvent('tasks-changed'));
};

export const addTask = (
  title: string,
  priority: Task['priority'] = 'none',
  category = '',
  dueDate?: number,
  repeat?: Task['repeat'],
): Task => {
  const task: Task = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2),
    title,
    completed: false,
    priority,
    category,
    ...(dueDate ? { dueDate } : {}),
    ...(repeat ? { repeat } : {}),
    createdAt: Date.now(),
  };
  saveTasks([task, ...getTasks()]);
  return task;
};

export const updateTaskTitle = (id: string, title: string): Task[] => {
  const tasks = getTasks().map(t => t.id === id ? { ...t, title } : t);
  saveTasks(tasks);
  return tasks;
};

export const updateTaskAI = (
  id: string,
  priority: Task['priority'],
  category: string,
  aiAdvice: string,
): Task[] => {
  const tasks = getTasks().map(t =>
    t.id === id ? { ...t, priority, category, aiAdvice } : t
  );
  saveTasks(tasks);
  return tasks;
};

export const toggleTask = (id: string): Task[] => {
  const tasks = getTasks().map(t => t.id === id ? { ...t, completed: !t.completed } : t);
  saveTasks(tasks);
  return tasks;
};

export const deleteTask = (id: string): Task[] => {
  const tasks = getTasks().filter(t => t.id !== id);
  saveTasks(tasks);
  return tasks;
};

export const reorderTasks = (ordered: Task[]): void => {
  saveTasks(ordered);
};

export const clearCompleted = (): Task[] => {
  const tasks = getTasks().filter(t => !t.completed);
  saveTasks(tasks);
  return tasks;
};
