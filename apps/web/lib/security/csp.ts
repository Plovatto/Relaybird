export const CSP_HEADER = 'content-security-policy';

type CspOptions = Readonly<{
  nonce: string;
  isDev: boolean;
  secure?: boolean;
  apiUrl?: string | undefined;
}>;

function apiOrigin(apiUrl: string | undefined): string[] {
  if (!apiUrl || !URL.canParse(apiUrl)) {
    return [];
  }
  const { origin, host, protocol } = new URL(apiUrl);
  const socketScheme = protocol === 'https:' ? 'wss' : 'ws';
  return [origin, `${socketScheme}://${host}`];
}

export function buildCsp({ nonce, isDev, secure = false, apiUrl }: CspOptions): string {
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
    'frame-ancestors': ["'none'"],
  };

  const parts = Object.entries(directives).map(([name, sources]) => `${name} ${sources.join(' ')}`);

  if (!isDev && secure) {
    parts.push('upgrade-insecure-requests');
  }

  return parts.join('; ');
}
