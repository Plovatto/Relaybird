export const CSP_HEADER = 'content-security-policy';

type CspOptions = Readonly<{
  nonce: string;
  isDev: boolean;
  secure?: boolean;
  apiUrl?: string | undefined;
  frameAncestors?: readonly string[];
}>;

const NO_FRAME_ANCESTORS = "'none'";
const FRAME_ANCESTOR_SOURCE =
  /^(?:\*|'none'|(?:https?:\/\/)?(?:\*\.)?[a-z0-9][a-z0-9.-]*(?::(?:\d{1,5}|\*))?)$/;

function frameAncestorSources(sources: readonly string[]): string[] {
  const safe = sources.filter((source) => FRAME_ANCESTOR_SOURCE.test(source));
  const hosts = safe.filter((source) => source !== NO_FRAME_ANCESTORS);
  return hosts.length > 0 ? hosts : [NO_FRAME_ANCESTORS];
}

function apiOrigin(apiUrl: string | undefined): string[] {
  if (!apiUrl || !URL.canParse(apiUrl)) {
    return [];
  }
  const { origin, host, protocol } = new URL(apiUrl);
  const socketScheme = protocol === 'https:' ? 'wss' : 'ws';
  return [origin, `${socketScheme}://${host}`];
}

export function buildCsp({
  nonce,
  isDev,
  secure = false,
  apiUrl,
  frameAncestors = [NO_FRAME_ANCESTORS],
}: CspOptions): string {
  const nonceSource = `'nonce-${nonce}'`;

  const directives: Record<string, string[]> = {
    'default-src': ["'self'"],
    'script-src': ["'self'", nonceSource, "'strict-dynamic'", ...(isDev ? ["'unsafe-eval'"] : [])],
    'style-src': isDev ? ["'self'", "'unsafe-inline'"] : ["'self'", nonceSource],
    'img-src': ["'self'", 'blob:', 'data:'],
    'font-src': ["'self'"],
    'connect-src': ["'self'", ...apiOrigin(apiUrl)],
    'object-src': ["'none'"],
    'base-uri': ["'self'"],
    'form-action': ["'self'"],
    'frame-ancestors': frameAncestorSources(frameAncestors),
  };

  const parts = Object.entries(directives).map(([name, sources]) => `${name} ${sources.join(' ')}`);

  if (!isDev && secure) {
    parts.push('upgrade-insecure-requests');
  }

  return parts.join('; ');
}
