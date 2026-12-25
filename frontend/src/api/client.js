import axios from 'axios';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '');
let memoryCsrfToken = '';

function readCookieValue(name) {
  if (typeof document === 'undefined' || !document.cookie) return '';
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${escaped}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : '';
}

export function setCsrfToken(token) {
  if (typeof token === 'string' && token.trim() !== '') {
    memoryCsrfToken = token.trim();
  }
}

export function clearCsrfToken() {
  memoryCsrfToken = '';
}

export function getCsrfToken() {
  return readCookieValue('skillsup_csrf') || memoryCsrfToken || '';
}

/**
 * Shared Axios client for SkillsUp PHP REST API endpoints.
 * Uses HttpOnly session cookies (withCredentials: true), CSRF protection on mutations,
 * and normalized API errors.
 */
export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 12000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const method = String(config?.method || 'get').toUpperCase();
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    const token = getCsrfToken();
    if (token) {
      config.headers = config.headers || {};
      config.headers['X-CSRF-Token'] = token;
    }
  }
  return config;
});

export class ApiRequestError extends Error {
  constructor(message, { status = 0, errors = {}, data = null, isNetworkError = false } = {}) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.errors = errors || {};
    this.data = data;
    this.isNetworkError = isNetworkError;
  }
}

apiClient.interceptors.response.use(
  (response) => {
    const payload = response.data;
    const maybeCsrf = payload?.data?.csrfToken;
    if (typeof maybeCsrf === 'string' && maybeCsrf.trim() !== '') {
      setCsrfToken(maybeCsrf);
    }
    return payload;
  },
  (error) => {
    const response = error?.response;
    if (!response) {
      return Promise.reject(
        new ApiRequestError(
          'Unable to reach the SkillsUp backend service. Please verify the PHP API server is running.',
          { status: 0, isNetworkError: true }
        )
      );
    }

    const payload = response.data || {};
    const status = response.status || 500;
    const message =
      payload.message ||
      (status >= 500
        ? 'Backend service encountered an internal error. Please try again later.'
        : 'Request could not be completed.');

    return Promise.reject(
      new ApiRequestError(message, {
        status,
        errors: payload.errors || {},
        data: payload.data ?? null,
        isNetworkError: false,
      })
    );
  }
);

export function normalizeApiError(err, fallback = 'Unable to connect to the server.') {
  if (err instanceof ApiRequestError) return err;
  return new ApiRequestError(err?.message || fallback, {
    status: err?.status || 0,
    errors: err?.errors || {},
    data: err?.data ?? null,
  });
}
