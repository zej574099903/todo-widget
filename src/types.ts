export interface Task {
  _id: string;
  title: string;
  completed: boolean;
  priority: 'high' | 'medium' | 'low' | 'none';
  category: string;
  dueDate?: string | null;
  aiAdvice?: string;
}

export interface User {
  username: string;
  email?: string;
}
