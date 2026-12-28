const STORAGE_KEY = 'slate_api_base_url';

function normalizeBaseUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  return trimmed.replace(/\/+$/, '');
}

/**
 * Returns the configured remote backend base URL (e.g. "https://my-slate-server.onrender.com").
 * Priority:
 * 1. User-configured URL saved in localStorage (via Color & App Settings)
 * 2. Build-time env var VITE_API_BASE_URL
 * 3. Empty string (same-origin relative URLs for standard web hosting)
 */
export function getApiBaseUrl(): string {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored !== null && stored.trim() !== '') {
      return normalizeBaseUrl(stored);
    }
  } catch {
    // ignore storage errors
  }

  const envUrl = import.meta.env.VITE_API_BASE_URL;
  if (typeof envUrl === 'string' && envUrl.trim() !== '') {
    return normalizeBaseUrl(envUrl);
  }

  return '';
}

export function setApiBaseUrl(url: string): string {
  const normalized = normalizeBaseUrl(url);
  try {
    if (normalized) {
      localStorage.setItem(STORAGE_KEY, normalized);
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
  return normalized;
}

export function apiUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const base = getApiBaseUrl();
  return base ? `${base}${normalizedPath}` : normalizedPath;
}

export function wsUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const base = getApiBaseUrl();

  if (base) {
    try {
      const parsed = new URL(base);
      const wsProtocol = parsed.protocol === 'https:' ? 'wss:' : 'ws:';
      return `${wsProtocol}//${parsed.host}${parsed.pathname.replace(/\/+$/, '')}${normalizedPath}`;
    } catch {
      const wsBase = base.replace(/^https:/i, 'wss:').replace(/^http:/i, 'ws:');
      return `${wsBase}${normalizedPath}`;
    }
  }

  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}${normalizedPath}`;
}

export function isPackagedApp(): boolean {
  if (typeof window === 'undefined') return false;
  const proto = window.location.protocol;
  return (
    proto === 'file:' ||
    proto === 'capacitor:' ||
    Boolean((window as any).slateDesktop?.isElectron) ||
    Boolean((window as any).Capacitor?.isNativePlatform?.())
  );
}
