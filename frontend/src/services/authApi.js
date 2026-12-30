const API_BASE = import.meta.env.VITE_API_URL || '/api/v1';
const FRIENDLY_CONNECTION_ERROR = 'We could not connect to the service. Please check your connection and try again.';
const FRIENDLY_AI_ERROR = 'We could not complete that request right now. Please try again shortly.';

function userSafeErrorMessage(message) {
  const value = String(message || '');
  if (/groq|gemini|provider|api[_ -]?key|\.env|econnrefused|econnreset|network error|unreadable json|model\s*\(/i.test(value)) return FRIENDLY_AI_ERROR;
  if (/could not reach the api|start the backend|localhost:5000/i.test(value)) return FRIENDLY_CONNECTION_ERROR;
  return value || 'The request could not be completed. Please try again.';
}
let csrfToken = null;
let csrfTokenPromise = null;
let refreshPromise = null;

async function getCsrfToken() {
  if (csrfToken) return csrfToken;
  if (!csrfTokenPromise) {
    csrfTokenPromise = fetch(`${API_BASE}/auth/csrf`, { credentials: 'include' })
      .then(async (response) => {
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(userSafeErrorMessage(payload.error?.message || 'Could not start a secure session.'));
        csrfToken = payload.csrfToken;
        return csrfToken;
      })
      .catch((error) => {
        if (error instanceof TypeError) throw new Error(FRIENDLY_CONNECTION_ERROR);
        throw error;
      })
      .finally(() => { csrfTokenPromise = null; });
  }
  return csrfTokenPromise;
}

async function requestRaw(path, { method = 'GET', body } = {}) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    headers['X-CSRF-Token'] = await getCsrfToken();
  }
  const response = await fetch(`${API_BASE}${path}`, { method, credentials: 'include', headers, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
  const payload = response.status === 204 ? {} : await response.json().catch(() => ({}));
  return { response, payload };
}

function throwApiError(response, payload) {
  const error = new Error(userSafeErrorMessage(payload.error?.message));
  error.code = payload.error?.code;
  error.status = response.status;
  error.details = payload.error?.details;
  throw error;
}

async function refreshSession() {
  if (!refreshPromise) {
    refreshPromise = requestRaw('/auth/refresh', { method: 'POST' })
      .then(({ response, payload }) => response.ok ? payload.data : null)
      .catch(() => null)
      .finally(() => { refreshPromise = null; });
  }
  return refreshPromise;
}

export async function apiRequest(path, { method = 'GET', body } = {}) {
  let response;
  let payload;
  try {
    ({ response, payload } = await requestRaw(path, { method, body }));
  } catch (error) {
    if (error instanceof TypeError) throw new Error(FRIENDLY_CONNECTION_ERROR);
    throw error;
  }
  const canRefresh = response.status === 401 && !/^\/auth\/(?:login|admin\/login|parent\/login|register|refresh|logout|logout-all|verify-email|resend-verification|forgot-password|reset-password)/.test(path);
  if (canRefresh && await refreshSession()) {
    try {
      ({ response, payload } = await requestRaw(path, { method, body }));
    } catch (error) {
      if (error instanceof TypeError) throw new Error(FRIENDLY_CONNECTION_ERROR);
      throw error;
    }
  }
  if (!response.ok) {
    throwApiError(response, payload);
  }
  // Paginated controllers return { data: [...], pagination } at the top level.
  // Keep both fields for list screens; unwrap ordinary { data: value } responses.
  if (payload.pagination) return { data: payload.data, pagination: payload.pagination };
  return payload.data;
}

export const authApi = {
  register: (data) => apiRequest('/auth/register', { method: 'POST', body: data }),
  login: (data) => apiRequest('/auth/login', { method: 'POST', body: data }),
  loginAdmin: (data) => apiRequest('/auth/admin/login', { method: 'POST', body: data }),
  loginParent: (data) => apiRequest('/auth/parent/login', { method: 'POST', body: data }),
  refresh: () => {
    return refreshSession().then((refreshed) => {
      if (!refreshed) throw new Error('Your session has expired. Please sign in again.');
      return refreshed;
    });
  },
  logout: () => apiRequest('/auth/logout', { method: 'POST' }),
  logoutAll: () => apiRequest('/auth/logout-all', { method: 'POST' }),
  verifyEmail: (email, otp) => apiRequest('/auth/verify-email', { method: 'POST', body: { email, otp } }),
  resendVerification: (email) => apiRequest('/auth/resend-verification', { method: 'POST', body: { email } }),
  requestPasswordReset: (email) => apiRequest('/auth/forgot-password', { method: 'POST', body: { email } }),
  resetPassword: (email, otp, password) => apiRequest('/auth/reset-password', { method: 'POST', body: { email, otp, password } }),
  changePassword: (currentPassword, newPassword) => apiRequest('/auth/change-password', { method: 'POST', body: { currentPassword, newPassword } }),
  getCurrentUser: () => apiRequest('/users/me'),
  updateProfile: (profile) => apiRequest('/users/me', { method: 'PATCH', body: profile }),
  getSessions: () => apiRequest('/auth/sessions'),
  revokeSession: (sessionId) => apiRequest(`/auth/sessions/${encodeURIComponent(sessionId)}`, { method: 'DELETE' }),
};
