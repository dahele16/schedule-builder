export const apiBaseUrl = normalizeApiBaseUrl(import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000');

export class ApiError extends Error {
  constructor(message, { status = null, kind = 'http', apiBaseUrl: baseUrl = apiBaseUrl } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.kind = kind;
    this.apiBaseUrl = baseUrl;
  }
}

export function normalizeApiBaseUrl(value) {
  return String(value || '').trim().replace(/\/+$/, '');
}

export function getGoogleOAuthStartUrl() {
  return `${apiBaseUrl}/auth/google/start`;
}

export async function generateSchedules(payload) {
  return requestJson('/schedules/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export async function listSavedSchedules() {
  return requestJson('/saved-schedules', {
    method: 'GET',
    credentials: 'include',
  });
}

export async function saveSchedule({ name, schedule }) {
  return requestJson('/saved-schedules', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, schedule }),
  });
}

async function requestJson(path, options) {
  let response;
  try {
    response = await fetch(`${apiBaseUrl}${path}`, options);
  } catch (error) {
    throw new ApiError(
      `Cannot reach the schedule API at ${apiBaseUrl}. Check VITE_API_BASE_URL, backend deployment status, and allowed CORS origins.`,
      { kind: 'reachability', apiBaseUrl },
    );
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const kind = response.status === 422 ? 'validation' : 'http';
    throw new ApiError(formatApiError(data) || `Request failed with HTTP ${response.status}.`, {
      status: response.status,
      kind,
      apiBaseUrl,
    });
  }

  return data;
}

function formatApiError(data) {
  if (typeof data?.detail === 'string') return data.detail;
  if (Array.isArray(data?.detail)) {
    return data.detail.map((error) => `${error.loc?.join('.') ?? 'field'}: ${error.msg}`).join(' ');
  }
  return '';
}
