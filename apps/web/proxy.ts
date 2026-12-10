import createMiddleware from 'next-intl/middleware';
import { NextRequest, NextResponse } from 'next/server';
import { routing } from './i18n/routing';
import { buildCsp, CSP_HEADER } from './lib/security/csp';
import { createNonce, NONCE_HEADER } from './lib/security/nonce';
import { handleEmbedRequest, isEmbedPath } from './lib/widget/embed-proxy';

const handleI18nRouting = createMiddleware(routing);

const REQUEST_OVERRIDE_PREFIX = 'x-middleware-request-';

function isPassThrough(response: NextResponse) {
  return !response.headers.has('location') && !response.headers.has('x-middleware-rewrite');
}

function withRequestHeaders(response: NextResponse, requestHeaders: Headers) {
  const forwardedHeaders = new Headers(requestHeaders);
  response.headers.forEach((value, name) => {
    if (name.startsWith(REQUEST_OVERRIDE_PREFIX)) {
      forwardedHeaders.set(name.slice(REQUEST_OVERRIDE_PREFIX.length), value);
    }
  });

  const forwarded = NextResponse.next({ request: { headers: forwardedHeaders } });
  response.headers.forEach((value, name) => {
    if (name.startsWith('x-middleware-')) {
      return;
    }
    if (name === 'set-cookie') {
      forwarded.headers.append(name, value);
      return;
    }
    forwarded.headers.set(name, value);
  });
  return forwarded;
}

export default function proxy(request: NextRequest) {
  if (isEmbedPath(request.nextUrl.pathname)) {
    return handleEmbedRequest(request);
  }

  const nonce = createNonce();
  const csp = buildCsp({
    nonce,
    isDev: process.env.NODE_ENV === 'development',
    secure: request.nextUrl.protocol === 'https:',
    apiUrl: process.env.NEXT_PUBLIC_API_URL,
  });

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set(NONCE_HEADER, nonce);
  requestHeaders.set(CSP_HEADER, csp);

  const intlResponse = handleI18nRouting(new NextRequest(request, { headers: requestHeaders }));
  const response = isPassThrough(intlResponse)
    ? withRequestHeaders(intlResponse, requestHeaders)
    : intlResponse;

  response.headers.set(CSP_HEADER, csp);
  return response;
}

export const config = {
  matcher: ['/((?!_next|_vercel|.*\\..*).*)', '/embed/:path*'],
};
