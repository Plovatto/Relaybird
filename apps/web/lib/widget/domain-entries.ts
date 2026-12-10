import { LOCAL_HOSTNAMES } from '@relaybird/loader/config';

export const DOMAIN_ENTRY_PROBLEMS = [
  'empty',
  'scheme',
  'path',
  'port',
  'host',
  'local_host',
  'wildcard',
] as const;

export type DomainEntryProblem = (typeof DOMAIN_ENTRY_PROBLEMS)[number];

export type DomainEntryResult =
  { valid: true; value: string } | { valid: false; problem: DomainEntryProblem };

const WILDCARD_PREFIX = '*.';
const MAX_HOST_LENGTH = 253;
const MAX_PORT = 65_535;
const ASCII_MAX = 127;
const HOST_PATTERN = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)*$/;
const NOT_HOST_CHARACTERS = /[\s/\\?#@]/;
const PORT_PATTERN = /^[1-9][0-9]{0,4}$/;
const IPV4_OCTET = '(?:25[0-5]|2[0-4][0-9]|1[0-9]{2}|[1-9][0-9]|[0-9])';
const IPV4_PATTERN = new RegExp(`^${IPV4_OCTET}(?:\\.${IPV4_OCTET}){3}$`);

const invalid = (problem: DomainEntryProblem): DomainEntryResult => ({ valid: false, problem });

const valid = (value: string): DomainEntryResult => ({ valid: true, value });

const isLocalHost = (host: string): boolean => LOCAL_HOSTNAMES.includes(host);

const isPort = (value: string): boolean => PORT_PATTERN.test(value) && Number(value) <= MAX_PORT;

const isAscii = (value: string): boolean =>
  Array.from(value).every((character) => (character.codePointAt(0) ?? 0) <= ASCII_MAX);

function toAscii(host: string): string {
  if (host === '' || isAscii(host)) {
    return host;
  }
  const url = `http://${host}`;
  return URL.canParse(url) ? new URL(url).hostname : '';
}

export function parseDomainEntry(raw: string, testMode: boolean): DomainEntryResult {
  const entry = raw.trim().toLowerCase();
  if (entry === '') return invalid('empty');
  if (entry.includes('://')) return invalid('scheme');
  if (NOT_HOST_CHARACTERS.test(entry)) return invalid('path');

  const wildcard = entry.startsWith(WILDCARD_PREFIX);
  const [hostPart = '', port, ...extra] = (wildcard ? entry.slice(2) : entry).split(':');
  const host = hostPart.includes('%') ? '' : toAscii(hostPart);
  if (
    extra.length > 0 ||
    host === '' ||
    host.length > MAX_HOST_LENGTH ||
    !HOST_PATTERN.test(host)
  ) {
    return invalid('host');
  }

  if (isLocalHost(host)) {
    if (!testMode) return invalid('local_host');
    if (wildcard) return invalid('wildcard');
    if (port === undefined) return valid(host);
    return isPort(port) ? valid(`${host}:${port}`) : invalid('port');
  }
  if (port !== undefined) return invalid('port');
  if (IPV4_PATTERN.test(host) || !host.includes('.')) return invalid('host');
  return valid(wildcard ? `${WILDCARD_PREFIX}${host}` : host);
}
