import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8080/api/v1';

export const api = axios.create({ baseURL: API_BASE });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  register: (data: RegisterData) => api.post('/auth/register', data),
  login: (data: LoginData) => api.post('/auth/login', data),
};

export const applicationsAPI = {
  create: (formData: FormData) =>
    api.post('/applications', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  getAll: () => api.get('/applications'),
  getById: (id: number) => api.get(`/applications/${id}`),
  exportPDF: (id: number) => api.get(`/applications/${id}/pdf`, { responseType: 'blob' }),
  getStatusHistory: (id: number) => api.get(`/applications/${id}/status-history`),
};

export const adminAPI = {
  getAll: (params?: { status?: string; search?: string }) =>
    api.get('/admin/applications', { params }),
  getById: (id: number) => api.get(`/admin/applications/${id}`),
  updateStatus: (id: number, data: { status: string; comment?: string }) =>
    api.patch(`/admin/applications/${id}/status`, data),
  getStats: () => api.get('/admin/stats'),
};

export interface RegisterData {
  email: string; password: string;
  first_name: string; last_name: string;
  middle_name?: string; phone?: string;
}
export interface LoginData { email: string; password: string; }

export interface User {
  id: number; email: string;
  first_name: string; last_name: string;
  middle_name?: string; phone?: string;
  role: 'user' | 'admin';
}

export interface Document {
  id: number; original_name: string;
  file_path: string; file_size: number;
  mime_type: string; created_at: string;
}

export interface StatusHistory {
  id: number; from_status: string; to_status: string;
  comment: string; created_at: string; changed_by: User;
}

export interface Application {
  id: number; user_id: number; user: User;
  faculty: string; program: string;
  education_form: string; description: string;
  status: string; created_at: string; updated_at: string;
  documents: Document[]; status_history: StatusHistory[];
  passport_series?: string; passport_number?: string;
  passport_issued_by?: string; passport_issued_date?: string;
  birth_date?: string; birthplace?: string; citizenship?: string;
}

export const STATUS_LABELS: Record<string, { label: string; color: string; bg: string }> = {
  'Новое':            { label: 'Новое',            color: '#2563eb', bg: '#dbeafe' },
  'На рассмотрении':  { label: 'На рассмотрении',  color: '#d97706', bg: '#fef3c7' },
  'Одобрено':         { label: 'Одобрено',         color: '#059669', bg: '#d1fae5' },
  'Отклонено':        { label: 'Отклонено',        color: '#dc2626', bg: '#fee2e2' },
  'Нужны документы':  { label: 'Нужны документы',  color: '#7c3aed', bg: '#ede9fe' },
};

export const FACULTIES = [
  'Факультет информационных технологий',
  'Факультет экономики и менеджмента',
  'Юридический факультет',
  'Факультет педагогики',
  'Факультет международных отношений',
];

export const PROGRAMS: Record<string, string[]> = {
  'Факультет информационных технологий': [
    'Информатика и вычислительная техника',
    'Программная инженерия',
    'Информационная безопасность',
  ],
  'Факультет экономики и менеджмента': ['Экономика', 'Менеджмент', 'Бухгалтерский учёт'],
  'Юридический факультет': ['Юриспруденция', 'Международное право'],
  'Факультет педагогики': ['Педагогика и психология', 'Дошкольное образование'],
  'Факультет международных отношений': ['Международные отношения', 'Регионоведение'],
};