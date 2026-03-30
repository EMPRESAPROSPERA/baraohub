import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';

const API_URL = import.meta.env.VITE_API_URL || '';
const IS_DEV = import.meta.env.DEV;
const HAS_BACKEND = Boolean(API_URL);

if (IS_DEV && !HAS_BACKEND) {
  console.warn('[API] VITE_API_URL não configurada — chamadas ao backend NestJS serão ignoradas.');
}

// Retry config — erros de rede e 503/504 são retentados com backoff exponencial
const MAX_RETRIES = 2;
const RETRY_BASE_DELAY_MS = 300;
const RETRYABLE_STATUS = new Set([503, 504]);

export { HAS_BACKEND };

export const api = axios.create({
  baseURL: API_URL || undefined,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

// --- Interceptor de Request: bloqueia chamadas sem backend + injeta JWT ---
import { supabase } from '@/core/lib/supabase';

api.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
  // Bloqueia qualquer request real quando o backend não está configurado
  if (!HAS_BACKEND) {
    const error = new Error(
      `[API] Backend não configurado (VITE_API_URL ausente). Request bloqueado: ${config.method?.toUpperCase()} ${config.url}`
    );
    error.name = 'BackendNotConfiguredError';
    return Promise.reject(error);
  }

  const { data: { session } } = await supabase.auth.getSession();
  if (session?.access_token) {
    config.headers.Authorization = `Bearer ${session.access_token}`;
  }

  // Extrair hub_company_id do JWT (está em user_metadata)
  if (session?.user?.user_metadata?.company_id) {
    config.headers['X-Hub-Company-ID'] = session.user.user_metadata.company_id;
  }

  // Timestamp para o interceptor de performance
  (config as InternalAxiosRequestConfig & { _startTime?: number })._startTime = Date.now();
  return config;
});

// --- Interceptor de Response: performance log + retry exponencial ---
api.interceptors.response.use(
  (response) => {
    if (IS_DEV) {
      const config = response.config as InternalAxiosRequestConfig & { _startTime?: number };
      const elapsed = config._startTime ? Date.now() - config._startTime : -1;
      const icon = elapsed > 1000 ? '🟡' : '✅';
      console.debug(`${icon} [API] ${config.method?.toUpperCase()} ${config.url} → ${response.status} | ${elapsed}ms`);
    }
    return response;
  },
  async (error: AxiosError) => {
    const config = error.config as (InternalAxiosRequestConfig & { _retryCount?: number; _startTime?: number }) | undefined;

    if (!config) {
      return Promise.reject(error);
    }

    config._retryCount = config._retryCount ?? 0;

    const isNetworkError = !error.response;
    const isRetryableStatus = error.response && RETRYABLE_STATUS.has(error.response.status);

    if ((isNetworkError || isRetryableStatus) && config._retryCount < MAX_RETRIES) {
      config._retryCount += 1;
      const delay = RETRY_BASE_DELAY_MS * config._retryCount;

      if (IS_DEV) {
        console.warn(
          `🔄 [API] Retrying ${config.method?.toUpperCase()} ${config.url} (attempt ${config._retryCount}/${MAX_RETRIES}) in ${delay}ms`,
        );
      }

      await new Promise((resolve) => setTimeout(resolve, delay));
      return api(config);
    }

    if (IS_DEV) {
      console.error('[API Error]', JSON.stringify(error.response?.data || error.message, null, 2));
    }

    return Promise.reject(error);
  },
);
