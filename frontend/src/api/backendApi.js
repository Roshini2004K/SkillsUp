import { apiClient, normalizeApiError } from './client';

/**
 * Checks PHP backend & MySQL database connectivity via GET /api/health.php.
 */
export async function checkBackendHealth() {
  try {
    const res = await apiClient.get('/health.php');
    return {
      ok: Boolean(res?.success),
      message: res?.message || 'Backend service is healthy.',
      data: res?.data || {},
    };
  } catch (err) {
    const normalized = normalizeApiError(err, 'Backend service is unavailable.');
    return {
      ok: false,
      status: normalized.status,
      message: normalized.message,
      data: normalized.data || { status: 'unavailable', database: 'unavailable' },
    };
  }
}

/**
 * Fetches published catalogue courses from GET /api/courses.php.
 */
export async function fetchCoursesCatalog(params = {}) {
  try {
    const res = await apiClient.get('/courses.php', { params });
    return {
      ok: true,
      courses: res?.data?.courses || [],
      count: res?.data?.count ?? 0,
    };
  } catch (err) {
    const normalized = normalizeApiError(err, 'Unable to load courses from backend API.');
    return {
      ok: false,
      status: normalized.status,
      message: normalized.message,
      courses: [],
    };
  }
}

/**
 * Fetches single published course metadata from GET /api/courses.php?slug=...
 */
export async function fetchCourseBySlugFromApi(slug) {
  try {
    const res = await apiClient.get('/courses.php', { params: { slug } });
    return {
      ok: true,
      course: res?.data?.course || null,
    };
  } catch (err) {
    const normalized = normalizeApiError(err, 'Unable to load course from backend API.');
    return {
      ok: false,
      status: normalized.status,
      message: normalized.message,
      course: null,
    };
  }
}

/**
 * Verifies a certificate ID against MySQL via GET /api/verify.php?id=...
 */
export async function verifyCertificateById(certId) {
  try {
    const res = await apiClient.get('/verify.php', { params: { id: certId } });
    return {
      ok: true,
      found: Boolean(res?.data?.found),
      databaseReady: Boolean(res?.data?.databaseReady ?? true),
      certificate: res?.data?.certificate || null,
      message: res?.message || 'Certificate verified.',
    };
  } catch (err) {
    const normalized = normalizeApiError(err, 'Certificate verification service is unavailable.');
    return {
      ok: false,
      found: false,
      status: normalized.status,
      databaseReady: normalized.data?.databaseReady === true,
      registeredCount: normalized.data?.registeredCount ?? null,
      checkedId: normalized.data?.checkedId ?? certId,
      message:
        normalized.status >= 500 || normalized.status === 0
          ? 'Verification server is unreachable or offline. Please ensure the PHP backend and MySQL database are running.'
          : normalized.message,
      errors: normalized.errors,
    };
  }
}

/**
 * Auth Foundation API calls (/api/auth/*)
 */
export async function registerUserApi({ fullName, email, password, countryCode = 'IN', phone = '' }) {
  try {
    const res = await apiClient.post('/auth/register.php', {
      fullName,
      email,
      password,
      countryCode,
      phone,
    });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Registration failed.');
  }
}

export async function loginUserApi({ email, password }) {
  try {
    const res = await apiClient.post('/auth/login.php', { email, password });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Sign-in failed.');
  }
}

export async function logoutUserApi() {
  try {
    const res = await apiClient.post('/auth/logout.php');
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Logout failed.');
  }
}

export async function fetchAuthProfileApi() {
  try {
    const res = await apiClient.get('/auth/profile.php');
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to load authenticated profile.');
  }
}

export async function updateAuthProfileApi(patch) {
  try {
    const res = await apiClient.patch('/auth/profile.php', patch);
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to update profile.');
  }
}
