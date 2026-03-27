const request = async (path: string, options?: RequestInit) => {
  const res = await fetch(path, {
    credentials: 'include',
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });
  return res;
};

export const login = (username: string, password: string) =>
  request('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });

export const logout = () => {
  document.cookie = 'token=; Max-Age=0; path=/;';
};

export const getMe = () => request('/api/auth/me');

export const getTasks = () => request('/api/tasks');

export const createTask = (data: {
  title: string;
  priority?: string | null;
  category?: string | null;
  dueDate?: Date | null;
}) =>
  request('/api/tasks', {
    method: 'POST',
    body: JSON.stringify(data),
  });

export const updateTask = (id: string, data: Partial<{ completed: boolean; title: string; priority: string }>) =>
  request(`/api/tasks/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });

export const deleteTask = (id: string) =>
  request(`/api/tasks/${id}`, { method: 'DELETE' });
