export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Recursively strips MongoDB operator keys ($-prefixed or containing dots)
 * and trims string values to prevent NoSQL operator injection.
 */
export function sanitizeInput<T>(input: T): T {
  if (typeof input === 'string') {
    return input.replace(/\0/g, '').trim() as unknown as T;
  }
  if (Array.isArray(input)) {
    return input.map((item) => sanitizeInput(item)) as unknown as T;
  }
  if (input !== null && typeof input === 'object') {
    const clean: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
      if (key.startsWith('$') || key.includes('.') || key === '__proto__' || key === 'constructor' || key === 'prototype') {
        continue;
      }
      clean[key] = sanitizeInput(value);
    }
    return clean as T;
  }
  return input;
}

export function normalizeDigits(raw: string): string {
  return raw.replace(/\D/g, '');
}

export function isSafeUrl(url: string): boolean {
  if (!url) return true;
  if (url.startsWith('/')) return !url.startsWith('//');
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
