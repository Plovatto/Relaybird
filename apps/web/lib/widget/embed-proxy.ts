import { type EmbedConfig, parseEmbedConfig } from '@relaybird/embed/config';
import { PUBLIC_KEY_PATTERN } from '@relaybird/loader/protocol';
import { type NextRequest, NextResponse } from 'next/server';
import { buildCsp, CSP_HEADER } from '../security/csp';
import { createNonce, NONCE_HEADER } from '../security/nonce';
import {
  EMBED_CONFIG_HEADER,
  encodeForwardedConfig,
  type ForwardedConfig,
} from './forwarded-config';
import { frameAncestorsFor, UNAVAILABLE_FRAME_ANCESTORS } from './frame-ancestors';

const CONFIG_TIMEOUT_MS = 2000;
const EMBED_KEY_PATH = /^\/embed\/([^/]+)\/?$/;
const NO_FRAME_ANCESTORS = ["'none'"];

export function isEmbedPath(pathname: string): boolean {
  return pathname === '/embed' || pathname.startsWith('/embed/');
}

function internalApiOrigin(): string | null {
  const configured = process.env.API_INTERNAL_URL ?? process.env.NEXT_PUBLIC_API_URL;
  if (!configured || !URL.canParse(configured)) {
    return null;
  }
  const url = new URL(configured);
  return url.protocol === 'https:' || url.protocol === 'http:' ? url.origin : null;
}

async function fetchEmbedConfig(publicKey: string): Promise<EmbedConfig | null> {
  const origin = internalApiOrigin();
  if (!origin) {
    return null;
  }
  try {
    const response = await fetch(`${origin}/api/widget/${encodeURIComponent(publicKey)}/config`, {
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(CONFIG_TIMEOUT_MS),
      headers: { accept: 'application/json' },
    });
    return response.ok ? parseEmbedConfig(await response.json()) : null;
  } catch {
    return null;
  }
}

type EmbedTarget = Readonly<{
  frameAncestors: readonly string[];
  forwarded?: ForwardedConfig;
}>;

async function resolveTarget(pathname: string): Promise<EmbedTarget> {
  const segment = EMBED_KEY_PATH.exec(pathname)?.[1];
  if (segment === undefined) {
    return { frameAncestors: NO_FRAME_ANCESTORS };
  }
  const config = PUBLIC_KEY_PATTERN.test(segment) ? await fetchEmbedConfig(segment) : null;
  if (!config) {
    return { frameAncestors: UNAVAILABLE_FRAME_ANCESTORS };
  }
  return { frameAncestors: frameAncestorsFor(config), forwarded: { publicKey: segment, config } };
}

export async function handleEmbedRequest(request: NextRequest): Promise<NextResponse> {
  const { frameAncestors, forwarded } = await resolveTarget(request.nextUrl.pathname);

  const headers = new Headers(request.headers);
  headers.delete(EMBED_CONFIG_HEADER);
  if (forwarded) {
    headers.set(EMBED_CONFIG_HEADER, encodeForwardedConfig(forwarded));
  }

  const nonce = createNonce();
  const csp = buildCsp({
    nonce,
    isDev: process.env.NODE_ENV === 'development',
    secure: request.nextUrl.protocol === 'https:',
    apiUrl: process.env.NEXT_PUBLIC_API_URL,
    frameAncestors,
  });
  headers.set(NONCE_HEADER, nonce);
  headers.set(CSP_HEADER, csp);

  const response = NextResponse.next({ request: { headers } });
  response.headers.set(CSP_HEADER, csp);
  response.headers.set('cache-control', 'no-store');
  response.headers.set('x-robots-tag', 'noindex, nofollow');
  return response;
}
