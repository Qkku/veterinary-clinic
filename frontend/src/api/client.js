import { config } from '@/config';

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }

  /** Field errors from an ASP.NET validation response, keyed by camelCase field name. */
  get fieldErrors() {
    const errors = this.data?.errors;
    if (!errors || typeof errors !== 'object') return {};
    return Object.fromEntries(
      Object.entries(errors).map(([field, messages]) => [
        field.charAt(0).toLowerCase() + field.slice(1),
        [].concat(messages).join(' '),
      ]),
    );
  }
}

const statusMessages = {
  400: 'Проверьте введённые данные.',
  401: 'Нужно войти в аккаунт.',
  403: 'Недостаточно прав для этого действия.',
  404: 'Данные не найдены.',
  409: 'Действие конфликтует с текущими данными. Обновите страницу.',
};

let getToken = () => null;
let onUnauthorized = () => {};

/** Set by the auth layer: where to read the token and what to do when it is rejected. */
export function configureApiClient(options) {
  if (options.getToken) getToken = options.getToken;
  if (options.onUnauthorized) onUnauthorized = options.onUnauthorized;
}

function buildUrl(path, query) {
  const url = `${config.apiBase}/${path}`;
  if (!query) return url;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== '') params.set(key, value);
  }
  const search = params.toString();
  return search ? `${url}?${search}` : url;
}

async function readBody(response) {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function messageFrom(data, status) {
  if (typeof data === 'string' && data.length < 300) return data;
  if (typeof data?.message === 'string') return data.message;
  const firstFieldError = data?.errors && Object.values(data.errors).flat()[0];
  if (typeof firstFieldError === 'string') return firstFieldError;
  return statusMessages[status] ?? `Ошибка сервера (${status}). Попробуйте позже.`;
}

export async function apiRequest(path, { method = 'GET', body, query, signal } = {}) {
  const token = getToken();
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;

  let payload;
  if (body instanceof FormData) {
    payload = body;
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(buildUrl(path, query), { method, headers, body: payload, signal });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ApiError('Нет связи с сервером. Проверьте подключение и попробуйте ещё раз.', 0);
  }

  const data = await readBody(response);
  if (!response.ok) {
    // A rejected token means the session is over (expired, banned or deactivated).
    if (response.status === 401 && token) onUnauthorized();
    throw new ApiError(messageFrom(data, response.status), response.status, data);
  }
  return data;
}

export const api = {
  get: (path, options) => apiRequest(path, { ...options, method: 'GET' }),
  post: (path, body, options) => apiRequest(path, { ...options, method: 'POST', body }),
  put: (path, body, options) => apiRequest(path, { ...options, method: 'PUT', body }),
  patch: (path, body, options) => apiRequest(path, { ...options, method: 'PATCH', body }),
  delete: (path, options) => apiRequest(path, { ...options, method: 'DELETE' }),
};
