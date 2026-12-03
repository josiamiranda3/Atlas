/**
 * Strictly validates external URLs to allow only http: and https: schemes.
 * Prevents javascript:, data:, vbscript:, file:, or malformed URIs from
 * reaching anchor hrefs or external links.
 */
export function sanitizeExternalHttpUrl(candidate: unknown): string | null {
  if (typeof candidate !== 'string') return null;
  const trimmed = candidate.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Resolves an optional environment endpoint override, accepting HTTPS URLs
 * (or HTTP localhost for local proxies) and falling back safely otherwise.
 */
export function resolveSafeEndpoint(envValue: unknown, fallbackUrl: string): string {
  const safe = sanitizeExternalHttpUrl(envValue);
  if (!safe) return fallbackUrl;
  try {
    const parsed = new URL(safe);
    if (
      parsed.protocol === 'https:' ||
      (parsed.protocol === 'http:' &&
        (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1'))
    ) {
      return safe;
    }
  } catch {
    return fallbackUrl;
  }
  return fallbackUrl;
}
