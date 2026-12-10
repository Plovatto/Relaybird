export type WidgetLocale = 'pt' | 'en';

export type WidgetSide = 'right' | 'left';

export interface LoaderConfig {
  color: string;
  position: WidgetSide;
  launcherLabel: string | null;
  defaultLocale: WidgetLocale;
  allowedDomains: string[];
  testMode: boolean;
}

export interface HostLocation {
  hostname: string;
  host: string;
}

const COLOR_PATTERN = /^#[0-9a-f]{6}$/;
export const MAX_LABEL_LENGTH = 30;
export const MAX_ALLOWED_DOMAINS = 10;
export const LOCAL_HOSTNAMES = ['localhost', '127.0.0.1'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isLocale(value: unknown): value is WidgetLocale {
  return value === 'pt' || value === 'en';
}

function isSide(value: unknown): value is WidgetSide {
  return value === 'right' || value === 'left';
}

export function parseConfig(value: unknown): LoaderConfig | null {
  if (!isRecord(value)) {
    return null;
  }
  const { color, position, launcherLabel, defaultLocale, allowedDomains, testMode } = value;
  if (typeof color !== 'string' || !COLOR_PATTERN.test(color)) {
    return null;
  }
  if (!isSide(position) || !isLocale(defaultLocale) || typeof testMode !== 'boolean') {
    return null;
  }
  if (launcherLabel !== null && typeof launcherLabel !== 'string') {
    return null;
  }
  if (
    !Array.isArray(allowedDomains) ||
    allowedDomains.length > MAX_ALLOWED_DOMAINS ||
    !allowedDomains.every((entry): entry is string => typeof entry === 'string')
  ) {
    return null;
  }
  const label = launcherLabel?.trim().slice(0, MAX_LABEL_LENGTH) ?? '';
  return {
    color,
    position,
    launcherLabel: label === '' ? null : label,
    defaultLocale,
    allowedDomains: allowedDomains.map((entry) => entry.toLowerCase()),
    testMode,
  };
}

export function isHostAllowed(location: HostLocation, config: LoaderConfig): boolean {
  const hostname = location.hostname.toLowerCase();
  const host = location.host.toLowerCase();
  if (config.testMode && LOCAL_HOSTNAMES.includes(hostname)) {
    return true;
  }
  return config.allowedDomains.some((entry) => {
    if (entry.startsWith('*.')) {
      return hostname.endsWith(entry.slice(1));
    }
    return entry.includes(':') ? entry === host : entry === hostname;
  });
}
