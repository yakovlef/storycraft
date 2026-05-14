const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

export function getTokens() {
  if (typeof window === 'undefined') return null;
  // TODO: убрать после отладки — временный обход авторизации
  return { accessToken: 'dev-bypass', refreshToken: 'dev-bypass' };
}

export function setTokens(accessToken: string, refreshToken: string) {
  localStorage.setItem('accessToken', accessToken);
  localStorage.setItem('refreshToken', refreshToken);
}

export function clearTokens() {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
}

// TODO: убрать после отладки — dev-bypass мок для API
const DEV_BYPASS = true;
const DEV_MOCKS: Record<string, unknown> = {
  '/auth/me': { id: 'dev', email: 'dev@test.com', name: 'Dev User', avatar: null },
  '/children': [],
  '/templates': [],
  '/books': [],
};

export async function fetchWithAuth(path: string, options: RequestInit = {}) {
  if (DEV_BYPASS && options.method === undefined) {
    const mock = DEV_MOCKS[path];
    if (mock !== undefined) {
      return new Response(JSON.stringify(mock), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
  }

  const tokens = getTokens();
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(tokens ? { Authorization: `Bearer ${tokens.accessToken}` } : {}),
      ...options.headers,
    },
  });
  return res;
}

export function getGoogleLoginUrl() {
  return `${API_URL}/auth/google`;
}
