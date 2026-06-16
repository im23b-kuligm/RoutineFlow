import axios from 'axios';
import type { Routine, Goal, Todo, User, Notification, ApiResponse } from '../types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  // Send the session cookie on every request — the backend sets it on login/register
  withCredentials: true,
});

// Auth API
export const authApi = {
  login: async (email: string, password: string) => {
    const response = await api.post<ApiResponse<{ token: string; user: User }>>('/auth/login', {
      email,
      password,
    });
    return response.data;
  },
  register: async (email: string, password: string, name: string) => {
    const response = await api.post<ApiResponse<{ token: string; user: User }>>('/auth/register', {
      email,
      password,
      name,
    });
    return response.data;
  },
  getCurrentUser: async () => {
    const response = await api.get<ApiResponse<User>>('/auth/me');
    return response.data;
  },
  logout: async () => {
    await api.post('/auth/logout');
  },
};

// Routines API
export const routineApi = {
  getAll: async () => {
    const response = await api.get<ApiResponse<Routine[]>>('/routines');
    return response.data;
  },
  getById: async (id: string) => {
    const response = await api.get<ApiResponse<Routine>>(`/routines/${id}`);
    return response.data;
  },
  create: async (routine: Omit<Routine, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => {
    const response = await api.post<ApiResponse<Routine>>('/routines', routine);
    return response.data;
  },
  update: async (id: string, routine: Partial<Routine>) => {
    const response = await api.put<ApiResponse<Routine>>(`/routines/${id}`, routine);
    return response.data;
  },
  delete: async (id: string) => {
    const response = await api.delete<ApiResponse<void>>(`/routines/${id}`);
    return response.data;
  },
};

// Goals API
export const goalApi = {
  getAll: async () => {
    const response = await api.get<ApiResponse<Goal[]>>('/goals');
    return response.data;
  },
  getById: async (id: string) => {
    const response = await api.get<ApiResponse<Goal>>(`/goals/${id}`);
    return response.data;
  },
  create: async (goal: Omit<Goal, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => {
    const response = await api.post<ApiResponse<Goal>>('/goals', goal);
    return response.data;
  },
  update: async (id: string, goal: Partial<Goal>) => {
    const response = await api.put<ApiResponse<Goal>>(`/goals/${id}`, goal);
    return response.data;
  },
  updateProgress: async (id: string, progress: number) => {
    const response = await api.patch<ApiResponse<Goal>>(`/goals/${id}/progress`, { progress });
    return response.data;
  },
  delete: async (id: string) => {
    const response = await api.delete<ApiResponse<void>>(`/goals/${id}`);
    return response.data;
  },
};

// Todos API
export const todoApi = {
  getAll: async (filters?: { completed?: boolean; priority?: string }) => {
    const response = await api.get<ApiResponse<Todo[]>>('/todos', { params: filters });
    return response.data;
  },
  getById: async (id: string) => {
    const response = await api.get<ApiResponse<Todo>>(`/todos/${id}`);
    return response.data;
  },
  create: async (todo: Omit<Todo, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => {
    const response = await api.post<ApiResponse<Todo>>('/todos', todo);
    return response.data;
  },
  update: async (id: string, todo: Partial<Todo>) => {
    const response = await api.put<ApiResponse<Todo>>(`/todos/${id}`, todo);
    return response.data;
  },
  toggleComplete: async (id: string) => {
    const response = await api.patch<ApiResponse<Todo>>(`/todos/${id}/toggle`);
    return response.data;
  },
  delete: async (id: string) => {
    const response = await api.delete<ApiResponse<void>>(`/todos/${id}`);
    return response.data;
  },
};

// Notifications API
export const notificationApi = {
  getAll: async () => {
    const response = await api.get<ApiResponse<Notification[]>>('/notifications');
    return response.data;
  },
  markAsRead: async (id: string) => {
    const response = await api.patch<ApiResponse<Notification>>(`/notifications/${id}/read`);
    return response.data;
  },
  markAllAsRead: async () => {
    const response = await api.patch<ApiResponse<void>>('/notifications/read-all');
    return response.data;
  },
};

export default api;
