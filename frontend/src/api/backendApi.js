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
    const res = await apiClient.get('/courses.php', {
      params: { ...params, _t: Date.now() },
    });
    return {
      ok: true,
      courses: res?.data?.courses || [],
      count: res?.data?.count ?? 0,
      taxonomy: res?.data?.taxonomy || null,
    };
  } catch (err) {
    const normalized = normalizeApiError(err, 'Unable to load courses from backend API.');
    return {
      ok: false,
      status: normalized.status,
      message: normalized.message,
      courses: [],
      taxonomy: null,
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
 * Fetches active eligible universities & programme offerings from GET /api/offerings.php.
 */
export async function fetchPublicOfferingsCatalogApi(params = {}) {
  try {
    const res = await apiClient.get('/offerings.php', { params });
    return {
      ok: true,
      universities: res?.data?.universities || [],
      offerings: res?.data?.offerings || [],
      todayUtc: res?.data?.todayUtc || '',
    };
  } catch (err) {
    throw normalizeApiError(err, 'Unable to load active universities and programme offerings.');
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
export async function registerUserApi({
  firstName = '',
  lastName = '',
  fullName = '',
  email,
  password,
  confirmPassword,
  countryCode = 'IN',
  dialCode = '+91',
  phone = '',
  termsAccepted = false,
  privacyAccepted = false,
}) {
  try {
    const res = await apiClient.post('/auth/register.php', {
      firstName,
      lastName,
      fullName,
      email,
      password,
      confirmPassword,
      countryCode,
      dialCode,
      phone,
      termsAccepted,
      privacyAccepted,
    });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Registration failed.');
  }
}

export async function checkEmailApi(email) {
  try {
    const res = await apiClient.post('/auth/check-email.php', { email });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to verify email right now.');
  }
}

export async function googleAuthApi(credential, rememberMe = true) {
  try {
    const res = await apiClient.post('/auth/google.php', { credential, rememberMe });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Google authentication failed.');
  }
}

export async function loginUserApi({ email, password, rememberMe = true }) {
  try {
    const res = await apiClient.post('/auth/login.php', { email, password, rememberMe });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Sign-in failed.');
  }
}

export async function fetchAuthCapabilitiesApi() {
  try {
    const res = await apiClient.get('/auth/capabilities.php');
    return res.data;
  } catch {
    return {
      googleConfigured: false,
      googleClientId: null,
      smtpConfigured: false,
      smsConfigured: false,
      smsProvider: 'none',
    };
  }
}

export async function signupFlowActionApi(payload) {
  try {
    const res = await apiClient.post('/auth/signup.php', payload);
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Signup request failed.');
  }
}

export async function fetchSignupFlowApi(flowId) {
  try {
    const res = await apiClient.get('/auth/signup.php', { params: { flowId } });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to resume registration session.');
  }
}

export async function mobileLoginActionApi(payload) {
  try {
    const res = await apiClient.post('/auth/mobile-login.php', payload);
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Mobile authentication failed.');
  }
}

export async function fetchAccountSecurityApi() {
  try {
    const res = await apiClient.get('/auth/account.php');
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to load account security details.');
  }
}

export async function accountSecurityActionApi(payload) {
  try {
    const res = await apiClient.post('/auth/account.php', payload);
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to update account security setting.');
  }
}

export async function fetchInstitutionInviteApi(token) {
  try {
    const res = await apiClient.get('/auth/institution-invite.php', { params: { token } });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Invalid or expired invitation.');
  }
}

export async function institutionInviteActionApi(payload) {
  try {
    const res = await apiClient.post('/auth/institution-invite.php', payload);
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to process invitation.');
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

export async function fetchAuthProfileApi({ optional = true } = {}) {
  try {
    const endpoint = optional ? '/auth/profile.php?optional=1' : '/auth/profile.php';
    const res = await apiClient.get(endpoint);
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

export async function requestPasswordResetApi(email) {
  try {
    const res = await apiClient.post('/auth/forgot-password.php', {
      action: 'request',
      email,
    });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to request password reset.');
  }
}

export async function confirmPasswordResetApi({ email, code, newPassword }) {
  try {
    const res = await apiClient.post('/auth/forgot-password.php', {
      action: 'reset',
      email,
      code,
      newPassword,
    });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to reset password.');
  }
}

/**
 * Admissions & Applications API (/api/applications.php)
 */
export async function fetchApplicationsApi() {
  try {
    const res = await apiClient.get('/applications.php');
    return res.data?.applications || [];
  } catch (err) {
    throw normalizeApiError(err, 'Unable to load applications.');
  }
}

export async function fetchApplicationByIdApi(applicationId) {
  try {
    const res = await apiClient.get(`/applications.php?id=${encodeURIComponent(applicationId)}`);
    return res.data?.application || null;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to load application details.');
  }
}

export async function saveApplicationDraftApi(payload) {
  try {
    const res = await apiClient.post('/applications.php', {
      ...payload,
      action: 'save_draft',
    });
    return res.data?.application;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to save application draft.');
  }
}

export async function submitApplicationApi(payload) {
  try {
    const res = await apiClient.post('/applications.php', {
      ...payload,
      action: 'submit',
    });
    return res.data?.application;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to submit application.');
  }
}

export async function resubmitApplicationDocsApi({ applicationId, documents, note = '' }) {
  try {
    const res = await apiClient.post('/applications.php', {
      action: 'resubmit_documents',
      applicationId,
      documents,
      note,
    });
    return res.data?.application;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to upload updated documents.');
  }
}

/**
 * Payments & Enrollments APIs (/api/payments.php, /api/enrollments.php)
 */
export async function fetchPaymentsApi() {
  try {
    const res = await apiClient.get('/payments.php');
    return res.data?.payments || [];
  } catch (err) {
    throw normalizeApiError(err, 'Unable to load payment history.');
  }
}

export async function processPaymentApi(payload) {
  try {
    const res = await apiClient.post('/payments.php', payload);
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to process payment.');
  }
}

export async function fetchEnrollmentsApi() {
  try {
    const res = await apiClient.get('/enrollments.php');
    return res.data?.enrollments || [];
  } catch (err) {
    throw normalizeApiError(err, 'Unable to load enrollments.');
  }
}

/**
 * Candidate Official Receipts & Course Entitlements (/api/receipts.php, /api/entitlements.php)
 */
export async function fetchCandidateReceiptsApi() {
  try {
    const res = await apiClient.get('/receipts.php');
    return res.data?.receipts || [];
  } catch (err) {
    throw normalizeApiError(err, 'Unable to load payment receipts.');
  }
}

export async function fetchCandidateReceiptDetailApi(receiptId) {
  try {
    const res = await apiClient.get('/receipts.php', { params: { id: receiptId } });
    return res.data?.receipt || null;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to load receipt details.');
  }
}

export async function fetchCandidateReceiptHtmlApi(receiptId) {
  try {
    return await apiClient.get('/receipts.php', {
      params: { id: receiptId, format: 'html' },
      responseType: 'text',
      headers: { Accept: 'text/html' },
    });
  } catch (err) {
    throw normalizeApiError(err, 'Unable to load printable receipt.');
  }
}

export async function fetchCandidateEntitlementsApi() {
  try {
    const res = await apiClient.get('/entitlements.php');
    return res.data?.entitlements || [];
  } catch (err) {
    throw normalizeApiError(err, 'Unable to load course access entitlements.');
  }
}

/**
 * Notifications API (/api/notifications.php)
 */
export async function fetchNotificationsApi() {
  try {
    const res = await apiClient.get('/notifications.php');
    return res.data?.notifications || [];
  } catch (err) {
    throw normalizeApiError(err, 'Unable to load notifications.');
  }
}

export async function markNotificationReadApi(id) {
  try {
    const res = await apiClient.patch('/notifications.php', { id });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to update notification.');
  }
}

/**
 * Smart Campus Progress API (/api/campus.php)
 */
export async function fetchCampusProgressApi(courseSlug) {
  try {
    const res = await apiClient.get('/campus.php', { params: { courseSlug } });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to load Smart Campus workspace.');
  }
}

export async function toggleCampusChapterApi(courseSlug, chapterId) {
  try {
    const res = await apiClient.post('/campus.php', {
      action: 'toggle_chapter',
      courseSlug,
      chapterId,
    });
    return res.data?.progress;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to update chapter progress.');
  }
}

export async function submitCampusAssignmentApi({ courseSlug, assignmentId, responseText, fileName }) {
  try {
    const res = await apiClient.post('/campus.php', {
      action: 'submit_assignment',
      courseSlug,
      assignmentId,
      responseText,
      fileName,
    });
    return res.data?.progress;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to submit assignment.');
  }
}

export async function submitCampusQuizApi(courseSlug, attempt) {
  try {
    const res = await apiClient.post('/campus.php', {
      action: 'submit_quiz',
      courseSlug,
      attempt,
    });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to record quiz attempt.');
  }
}

/**
 * Admin / Advisor API (/api/admin.php & /api/admin/*)
 */
export async function fetchAdminSessionApi() {
  try {
    const res = await apiClient.get('/admin/auth.php');
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to verify administrator session.');
  }
}

export async function adminLoginApi({ email, password }) {
  try {
    const res = await apiClient.post('/admin/auth.php', {
      action: 'login',
      email,
      password,
    });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Administrator sign-in failed.');
  }
}

export async function adminVerify2faApi({ challengeToken, code, useRecoveryCode = false }) {
  try {
    const res = await apiClient.post('/admin/auth.php', {
      action: 'verify_2fa',
      challengeToken,
      code,
      useRecoveryCode,
    });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Two-factor verification failed.');
  }
}

export async function adminLogoutApi() {
  try {
    const res = await apiClient.post('/admin/auth.php', { action: 'logout' });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Administrator logout failed.');
  }
}

export async function adminRegenerateRecoveryCodesApi(currentCode) {
  try {
    const res = await apiClient.post('/admin/auth.php', {
      action: 'regenerate_recovery_codes',
      currentCode,
    });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to regenerate recovery codes.');
  }
}

export async function fetchAdminDashboardApi() {
  try {
    const res = await apiClient.get('/admin/dashboard.php');
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to load admin dashboard metrics.');
  }
}

export async function fetchAdminUsersApi(params = {}) {
  try {
    const res = await apiClient.get('/admin/users.php', { params });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to load users.');
  }
}

export async function fetchAdminUserDetailApi(userId) {
  try {
    const res = await apiClient.get('/admin/users.php', { params: { id: userId } });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to load user profile details.');
  }
}

export async function updateAdminUserStatusApi(userId, status) {
  try {
    const res = await apiClient.patch('/admin/users.php', {
      action: 'update_status',
      userId,
      status,
    });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to update user status.');
  }
}

export async function fetchAdminUniversitiesApi(params = {}) {
  try {
    const res = await apiClient.get('/admin/universities.php', { params });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to load partner universities.');
  }
}

export async function fetchAdminUniversityDetailApi(id) {
  try {
    const res = await apiClient.get('/admin/universities.php', { params: { id } });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to load university details.');
  }
}

export async function createAdminUniversityApi(payload) {
  try {
    const res = await apiClient.post('/admin/universities.php', {
      action: 'create',
      ...payload,
    });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to create university.');
  }
}

export async function updateAdminUniversityApi(universityId, payload) {
  try {
    const res = await apiClient.patch('/admin/universities.php', {
      action: 'update',
      universityId,
      ...payload,
    });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to update university.');
  }
}

export async function deleteAdminUniversityApi(universityId) {
  try {
    const res = await apiClient.delete('/admin/universities.php', {
      data: { action: 'delete', universityId },
    });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to delete university.');
  }
}

export async function bulkAdminUniversitiesApi(action, universityIds) {
  try {
    const res = await apiClient.post('/admin/universities.php', {
      action,
      universityIds,
    });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to complete bulk university action.');
  }
}

export async function fetchAdminOfferingsApi(params = {}) {
  try {
    const res = await apiClient.get('/admin/offerings.php', { params });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to load programme offerings.');
  }
}

export async function createAdminOfferingApi(payload) {
  try {
    const res = await apiClient.post('/admin/offerings.php', {
      action: 'create',
      ...payload,
    });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to create programme offering.');
  }
}

export async function updateAdminOfferingApi(offeringId, payload) {
  try {
    const res = await apiClient.patch('/admin/offerings.php', {
      action: 'update',
      offeringId,
      ...payload,
    });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to update programme offering.');
  }
}

export async function fetchAdminOverviewApi() {
  try {
    const res = await apiClient.get('/admin.php');
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to load admin dashboard.');
  }
}

export async function adminActionApi(payload) {
  try {
    const res = await apiClient.post('/admin.php', payload);
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to complete admin action.');
  }
}

export async function adminChangePasswordApi({ currentPassword, newPassword, confirmPassword }) {
  try {
    const res = await apiClient.post('/admin/auth.php', {
      action: 'change_password',
      currentPassword,
      newPassword,
      confirmPassword,
    });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to update password.');
  }
}

export async function fetchAdminInstitutionAdminsApi(params = {}) {
  try {
    const res = await apiClient.get('/admin/institution-admins.php', { params });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to load institution administrators.');
  }
}

export async function createAdminInstitutionAdminApi(payload) {
  try {
    const res = await apiClient.post('/admin/institution-admins.php', {
      action: 'create',
      ...payload,
    });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to create institution administrator.');
  }
}

export async function inviteAdminInstitutionAdminApi(payload) {
  try {
    const res = await apiClient.post(
      '/admin/institution-admins.php',
      {
        action: 'invite',
        ...payload,
      },
      { timeout: 25000 }
    );
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to invite institution administrator.');
  }
}

export async function resendAdminInstitutionInviteApi(assignmentId) {
  try {
    const res = await apiClient.post(
      '/admin/institution-admins.php',
      {
        action: 'resend_invite',
        assignmentId,
      },
      { timeout: 25000 }
    );
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to resend institution invitation.');
  }
}

export async function updateAdminInstitutionAdminApi(assignmentId, payload) {
  try {
    const res = await apiClient.patch('/admin/institution-admins.php', {
      action: 'update',
      assignmentId,
      ...payload,
    });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to update institution administrator.');
  }
}

export async function fetchAdminPaymentsApi(params = {}) {
  try {
    const res = await apiClient.get('/admin/payments.php', { params });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to load admin payments.');
  }
}

export async function fetchAdminPaymentDetailApi(paymentId) {
  try {
    const res = await apiClient.get('/admin/payments.php', { params: { id: paymentId } });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to load payment details.');
  }
}

export async function fetchAdminReceiptsApi(params = {}) {
  try {
    const res = await apiClient.get('/admin/receipts.php', { params });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to load official receipts.');
  }
}

export async function fetchAdminReceiptDetailApi(receiptId) {
  try {
    const res = await apiClient.get('/admin/receipts.php', { params: { id: receiptId } });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to load receipt details.');
  }
}

export async function fetchAdminReceiptHtmlApi(receiptId) {
  try {
    return await apiClient.get('/admin/receipts.php', {
      params: { id: receiptId, format: 'html' },
      responseType: 'text',
      headers: { Accept: 'text/html' },
    });
  } catch (err) {
    throw normalizeApiError(err, 'Unable to load printable receipt.');
  }
}

export async function adjustAdminReceiptStatusApi(
  receiptId,
  status,
  note,
  adjustmentType = 'administrative_adjustment',
  idempotencyKey = ''
) {
  try {
    const res = await apiClient.patch('/admin/receipts.php', {
      action: 'adjust_status',
      receiptId,
      status,
      adjustmentType,
      adjustmentNote: note,
      idempotencyKey: idempotencyKey || undefined,
    });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to update receipt status.');
  }
}

export async function fetchAdminEntitlementsApi(params = {}) {
  try {
    const res = await apiClient.get('/admin/entitlements.php', { params });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to load course access entitlements.');
  }
}

export async function updateAdminEntitlementStatusApi(entitlementId, status, reason = '', accessEndAt = '') {
  try {
    const res = await apiClient.patch('/admin/entitlements.php', {
      action: 'update_status',
      entitlementId,
      status,
      reason,
      accessEndAt,
    });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to update course access entitlement.');
  }
}

/**
 * Institution Admin API calls (/api/institution/*)
 */
export async function fetchInstitutionOverviewApi() {
  try {
    const res = await apiClient.get('/institution/overview.php');
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to load institution overview.');
  }
}

export async function fetchInstitutionOfferingsApi(params = {}) {
  try {
    const res = await apiClient.get('/institution/offerings.php', { params });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to load institution programme offerings.');
  }
}

export async function updateInstitutionOfferingRequirementsApi(payload) {
  try {
    const res = await apiClient.post('/institution/offerings.php', {
      action: 'update_admission_requirements',
      ...payload,
    });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to update admission requirements.');
  }
}

export async function fetchInstitutionEnrollmentsApi(params = {}) {
  try {
    const res = await apiClient.get('/institution/enrollments.php', { params });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to load enrolled candidates.');
  }
}

export async function fetchInstitutionEnrollmentDetailApi(enrollmentId) {
  try {
    const res = await apiClient.get('/institution/enrollments.php', { params: { id: enrollmentId } });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to load enrolled candidate details.');
  }
}

/**
 * Saved Programmes API (/api/saved-courses.php)
 */
export async function fetchSavedCoursesApi() {
  try {
    const res = await apiClient.get('/saved-courses.php');
    return res.data?.savedCourses || [];
  } catch (err) {
    throw normalizeApiError(err, 'Unable to load saved programmes.');
  }
}

export async function toggleSavedCourseApi(courseSlug, action = 'toggle') {
  try {
    const res = await apiClient.post('/saved-courses.php', { courseSlug, action });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to update saved programmes.');
  }
}

/**
 * Authenticated Support Enquiries API (/api/contact.php GET)
 */
export async function fetchSupportEnquiriesApi() {
  try {
    const res = await apiClient.get('/contact.php');
    return res.data?.enquiries || [];
  } catch (err) {
    throw normalizeApiError(err, 'Unable to load support enquiries.');
  }
}

export async function fetchApplicationDocumentsApi(applicationId) {
  try {
    const res = await apiClient.get('/documents.php', { params: { applicationId } });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to load application documents.');
  }
}

export async function uploadApplicationDocumentApi({
  applicationId,
  category,
  docType,
  file,
  replacesDocumentId = '',
}) {
  try {
    const formData = new FormData();
    formData.append('applicationId', applicationId);
    formData.append('category', category);
    if (docType) formData.append('docType', docType);
    if (replacesDocumentId) formData.append('replacesDocumentId', replacesDocumentId);
    formData.append('file', file);
    const res = await apiClient.post('/documents.php', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to upload document.');
  }
}

export async function reviewApplicationDocumentApi({ docId, verifiedStatus, rejectionReason = '' }) {
  try {
    const res = await apiClient.post('/documents.php', {
      action: 'review',
      docId,
      verifiedStatus,
      rejectionReason,
    });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to review document.');
  }
}

export function getDocumentDownloadUrl(docId) {
  return `/api/documents.php?id=${encodeURIComponent(docId)}&download=1`;
}

export async function fetchNotificationPreferencesApi() {
  try {
    const res = await apiClient.get('/notification-preferences.php');
    return res.data?.preferences || null;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to load notification preferences.');
  }
}

export async function updateNotificationPreferencesApi(preferences) {
  try {
    const res = await apiClient.patch('/notification-preferences.php', preferences);
    return res.data?.preferences || null;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to save notification preferences.');
  }
}

export async function setSavedCourseStageApi(courseSlug, shortlistStage) {
  try {
    const res = await apiClient.post('/saved-courses.php', {
      courseSlug,
      action: 'set_stage',
      shortlistStage,
    });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to update shortlist stage.');
  }
}

export async function fetchComparisonsApi(slugs = [], countryCode = '') {
  try {
    const params = {};
    if (Array.isArray(slugs) && slugs.length > 0) params.slugs = slugs.join(',');
    if (countryCode) params.countryCode = countryCode;
    const res = await apiClient.get('/comparisons.php', { params });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to load programme comparisons.');
  }
}

export async function saveComparisonApi(courseSlugs, title = '') {
  try {
    const res = await apiClient.post('/comparisons.php', { courseSlugs, title });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to save programme comparison.');
  }
}

export async function deleteComparisonApi(comparisonId) {
  try {
    const res = await apiClient.delete('/comparisons.php', { params: { id: comparisonId } });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to delete saved comparison.');
  }
}

export async function fetchReadinessHistoryApi() {
  try {
    const res = await apiClient.get('/readiness.php');
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to load readiness assessments.');
  }
}

export async function assessReadinessApi(payload) {
  try {
    const res = await apiClient.post('/readiness.php', payload);
    return res.data?.assessment || null;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to assess admission readiness.');
  }
}

export async function fetchDiscoveryApi() {
  try {
    const res = await apiClient.get('/discovery.php');
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to load programme recommendations.');
  }
}

export async function saveDiscoveryPreferencesApi(preferences) {
  try {
    const res = await apiClient.patch('/discovery.php', preferences);
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to save discovery preferences.');
  }
}

export async function fetchFeePlannerApi(courseSlug = '', countryCode = '') {
  try {
    const params = {};
    if (courseSlug) params.courseSlug = courseSlug;
    if (countryCode) params.countryCode = countryCode;
    const res = await apiClient.get('/fee-planner.php', { params });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to load transparent fee planner.');
  }
}

export async function fetchInstitutionApplicationsApi(params = {}) {
  try {
    const res = await apiClient.get('/institution/applications.php', { params });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to load institution applications.');
  }
}

export async function submitInstitutionRecommendationApi({ applicationId, recommendation, note = '' }) {
  try {
    const res = await apiClient.post('/institution/applications.php', {
      action: 'submit_recommendation',
      applicationId,
      recommendation,
      note,
    });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to submit institution recommendation.');
  }
}

export async function reviewInstitutionDocumentApi({ docId, verifiedStatus, rejectionReason = '' }) {
  try {
    const res = await apiClient.post('/documents.php', {
      action: 'review',
      docId,
      verifiedStatus,
      rejectionReason,
    });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to update document review status.');
  }
}

export async function refundAdminPaymentApi({ paymentId, note = '' }) {
  try {
    const res = await apiClient.post('/admin/payments.php', {
      action: 'refund_payment',
      paymentId,
      verificationNote: note,
    });
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to refund payment.');
  }
}

/* ==================== PHASE I: INSTITUTION ONBOARDING ==================== */
export async function registerInstitutionOnboardingApi(payload) {
  try {
    const res = await apiClient.post('/institution/register.php', payload);
    return res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to register institution.');
  }
}

export async function fetchInstitutionOnboardingApi(universityId = '') {
  try {
    const res = await apiClient.get('/institution/onboarding.php', {
      params: universityId ? { universityId } : {},
    });
    return res.data?.data || res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to load institution onboarding status.');
  }
}

export async function postInstitutionOnboardingActionApi(payload) {
  try {
    const res = await apiClient.post('/institution/onboarding.php', payload);
    return res.data?.data || res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to update institution onboarding.');
  }
}

export async function uploadInstitutionDocumentApi({ universityId = '', docType, replacesDocumentId = '', file }) {
  try {
    const formData = new FormData();
    if (universityId) formData.append('universityId', universityId);
    formData.append('docType', docType);
    if (replacesDocumentId) formData.append('replacesDocumentId', replacesDocumentId);
    formData.append('file', file);
    const res = await apiClient.post('/institution/documents.php', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data?.data || res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to upload institution document.');
  }
}

export async function reviewInstitutionVerificationDocApi({ documentId, verifiedStatus, remarks = '' }) {
  try {
    const res = await apiClient.post('/institution/documents.php', {
      action: 'review',
      documentId,
      verifiedStatus,
      remarks,
    });
    return res.data?.data || res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to review institution document.');
  }
}

/* ==================== ADMIN & INSTITUTION PROGRAMMES (COURSES) ==================== */

export async function fetchAdminCoursesApi(params = {}) {
  try {
    const res = await apiClient.get('/admin/courses.php', {
      params: { ...params, _t: Date.now() },
    });
    return res.data?.data || res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to load programmes from database.');
  }
}

export async function createAdminCourseApi(payload) {
  try {
    const res = await apiClient.post('/admin/courses.php', {
      action: 'create',
      ...payload,
    });
    return res.data?.data || res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to create programme.');
  }
}

export async function updateAdminCourseApi(id, payload) {
  try {
    const res = await apiClient.patch('/admin/courses.php', {
      action: 'update',
      id,
      ...payload,
    });
    return res.data?.data || res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to update programme.');
  }
}

export async function setAdminCourseStatusApi(id, action) {
  try {
    const res = await apiClient.patch('/admin/courses.php', {
      action,
      id,
    });
    return res.data?.data || res.data;
  } catch (err) {
    throw normalizeApiError(err, `Unable to ${action} programme.`);
  }
}

export async function reviewAdminCourseApi(id, decision, remarks = '') {
  try {
    const res = await apiClient.patch('/admin/courses.php', {
      action: 'review',
      id,
      decision,
      remarks,
    });
    return res.data?.data || res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to submit programme review.');
  }
}

export async function deleteAdminCourseApi(id) {
  try {
    const res = await apiClient.delete('/admin/courses.php', { params: { id } });
    return res.data?.data || res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to delete programme.');
  }
}

export async function fetchInstitutionCoursesApi(params = {}) {
  try {
    const res = await apiClient.get('/institution/courses.php', {
      params: { ...params, _t: Date.now() },
    });
    return res.data?.data || res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to load institution programmes.');
  }
}

export async function createInstitutionCourseApi(payload) {
  try {
    const res = await apiClient.post('/institution/courses.php', {
      action: 'create',
      ...payload,
    });
    return res.data?.data || res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to create institution programme.');
  }
}

export async function updateInstitutionCourseApi(id, payload) {
  try {
    const res = await apiClient.patch('/institution/courses.php', {
      action: 'update',
      id,
      ...payload,
    });
    return res.data?.data || res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to update institution programme.');
  }
}

export async function setInstitutionCourseStatusApi(id, action) {
  try {
    const res = await apiClient.patch('/institution/courses.php', {
      action,
      id,
    });
    return res.data?.data || res.data;
  } catch (err) {
    throw normalizeApiError(err, `Unable to ${action} institution programme.`);
  }
}

export async function submitInstitutionCourseApi(id, action = 'submit_for_review') {
  try {
    const res = await apiClient.patch('/institution/courses.php', {
      action,
      id,
    });
    return res.data?.data || res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to submit programme for review.');
  }
}

export async function deleteInstitutionCourseApi(id) {
  try {
    const res = await apiClient.delete('/institution/courses.php', { params: { id } });
    return res.data?.data || res.data;
  } catch (err) {
    throw normalizeApiError(err, 'Unable to delete institution programme.');
  }
}
