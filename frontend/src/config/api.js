const configuredBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();

if (!configuredBaseUrl) {
  throw new Error('VITE_API_BASE_URL is missing. Set it in frontend/.env (see frontend/.env.example).');
}

let parsedBaseUrl;
try {
  parsedBaseUrl = new URL(configuredBaseUrl);
} catch {
  throw new Error('VITE_API_BASE_URL must be an absolute HTTP or HTTPS URL ending in /api/v1.');
}

if (
  !['http:', 'https:'].includes(parsedBaseUrl.protocol) ||
  parsedBaseUrl.username ||
  parsedBaseUrl.password ||
  parsedBaseUrl.search ||
  parsedBaseUrl.hash ||
  !parsedBaseUrl.pathname.replace(/\/+$/, '').endsWith('/api/v1')
) {
  throw new Error('VITE_API_BASE_URL must be an HTTP or HTTPS API URL ending in /api/v1, without credentials or query parameters.');
}

export const API_BASE_URL = parsedBaseUrl.toString().replace(/\/+$/, '');

export function apiUrl(path) {
  if (typeof path !== 'string' || !path.trim()) {
    throw new Error('API paths must be non-empty relative paths.');
  }

  const relativePath = path.trim().replace(/^\/+/, '');
  if (/^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(relativePath) || /^api\/v1(?:\/|\?|#|$)/i.test(relativePath)) {
    throw new Error('API paths must be relative to VITE_API_BASE_URL and must not repeat /api/v1.');
  }

  return `${API_BASE_URL}/${relativePath}`;
}
