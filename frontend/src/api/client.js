import axios from 'axios';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '');

/**
 * Shared Axios client for SkillsUp PHP REST API endpoints.
 * Uses HttpOnly session cookies (withCredentials: true) and normalizes API errors.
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
  (response) => response.data,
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
