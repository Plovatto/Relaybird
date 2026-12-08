import { headers } from 'next/headers';
import { NONCE_HEADER } from './nonce';

export async function getNonce(): Promise<string | undefined> {
  const requestHeaders = await headers();
  return requestHeaders.get(NONCE_HEADER) ?? undefined;
}
