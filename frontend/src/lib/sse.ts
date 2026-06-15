import { API_URL, getTokens } from './auth';

export interface SseEvent {
  event: string;
  data: unknown;
}

export async function* streamSse(
  path: string,
  signal?: AbortSignal,
): AsyncGenerator<SseEvent> {
  const tokens = getTokens();
  const res = await fetch(`${API_URL}${path}`, {
    headers: {
      ...(tokens ? { Authorization: `Bearer ${tokens.accessToken}` } : {}),
    },
    signal,
  });

  if (!res.ok || !res.body) {
    throw new Error(`SSE failed: ${res.status}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let sep = buffer.indexOf('\n\n');
    while (sep !== -1) {
      const raw = buffer.slice(0, sep);
      buffer = buffer.slice(sep + 2);
      const parsed = parseBlock(raw);
      if (parsed) yield parsed;
      sep = buffer.indexOf('\n\n');
    }
  }
}

function parseBlock(block: string): SseEvent | null {
  let event = 'message';
  let data = '';
  for (const line of block.split('\n')) {
    if (line.startsWith('event:')) event = line.slice(6).trim();
    else if (line.startsWith('data:')) data += line.slice(5).trim();
  }
  if (!data) return null;
  try {
    return { event, data: JSON.parse(data) };
  } catch {
    return { event, data };
  }
}
