import axios from 'axios';

// Detecta se está em dev ou prod (para futuro deploy)
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1';

export const api = axios.create({
  baseURL: API_URL,
  timeout: 30000, // 30 seconds for remote stability
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor to inject Supabase Token
import { supabase } from '@/core/lib/supabase';

api.interceptors.request.use(async (config) => {
  const { data: { session } } = await supabase.auth.getSession();
  
  if (session?.access_token) {
    config.headers.Authorization = `Bearer ${session.access_token}`;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('[API Error]', JSON.stringify(error.response?.data || error.message, null, 2));
    return Promise.reject(error);
  }
);
