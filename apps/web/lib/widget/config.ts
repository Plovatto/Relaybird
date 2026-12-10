import {
  LOCAL_HOSTNAMES,
  parseConfig,
  type LoaderConfig,
  type WidgetLocale,
} from '@relaybird/loader/config';

export type EmbedConfig = LoaderConfig &
  Readonly<{
    organizationName: string;
    assistantName: string;
    welcome: Readonly<Record<WidgetLocale, string>>;
    showBadge: boolean;
    handoffEnabled: boolean;
  }>;

export const MAX_NAME_LENGTH = 120;
export const MAX_WELCOME_LENGTH = 1000;
export const MAX_DOMAIN_ENTRY_LENGTH = 253;
const ALLOWED_DOMAIN_ENTRY = /^(?:\*\.)?[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?(?::\d{1,5})?$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isBoundedText(value: unknown, max: number): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= max;
}

function isLocalEntry(entry: string): boolean {
  const hostname = entry.split(':')[0] ?? '';
  return LOCAL_HOSTNAMES.includes(hostname);
}

function usableDomains(config: LoaderConfig): string[] {
  return config.allowedDomains.filter(
    (entry) =>
      entry.length <= MAX_DOMAIN_ENTRY_LENGTH &&
      ALLOWED_DOMAIN_ENTRY.test(entry) &&
      (config.testMode || !isLocalEntry(entry)),
  );
}

export function parseEmbedConfig(value: unknown): EmbedConfig | null {
  const base = parseConfig(value);
  if (!base || !isRecord(value)) {
    return null;
  }
  const { organizationName, assistantName, welcome, showBadge, handoffEnabled } = value;
  if (!isBoundedText(organizationName, MAX_NAME_LENGTH)) {
    return null;
  }
  if (!isBoundedText(assistantName, MAX_NAME_LENGTH)) {
    return null;
  }
  if (!isRecord(welcome) || typeof welcome.pt !== 'string' || typeof welcome.en !== 'string') {
    return null;
  }
  if (welcome.pt.length > MAX_WELCOME_LENGTH || welcome.en.length > MAX_WELCOME_LENGTH) {
    return null;
  }
  if (typeof showBadge !== 'boolean' || typeof handoffEnabled !== 'boolean') {
    return null;
  }
  return {
    ...base,
    allowedDomains: usableDomains(base),
    organizationName: organizationName.trim(),
    assistantName: assistantName.trim(),
    welcome: { pt: welcome.pt, en: welcome.en },
    showBadge,
    handoffEnabled,
  };
}
