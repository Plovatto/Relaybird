export const VERIFICATION_SNIPPET = [
  "import { createHmac, timingSafeEqual } from 'node:crypto';",
  '',
  'export function verify(rawBody, header, secret) {',
  "  const parts = Object.fromEntries(header.split(',').map((part) => part.split('=')));",
  '  const signed = `${parts.t}.${rawBody}`;',
  "  const expected = createHmac('sha256', secret).update(signed).digest('hex');",
  '  const received = String(parts.v1);',
  '  return (',
  '    expected.length === received.length &&',
  '    timingSafeEqual(Buffer.from(expected), Buffer.from(received))',
  '  );',
  '}',
].join('\n');
