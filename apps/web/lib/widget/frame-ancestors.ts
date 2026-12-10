import type { EmbedConfig } from '@relaybird/embed/config';

const TEST_MODE_SOURCES = ['http://localhost:*', 'http://127.0.0.1:*'];

export const UNAVAILABLE_FRAME_ANCESTORS = ['*'];

export function frameAncestorsFor(config: Pick<EmbedConfig, 'allowedDomains' | 'testMode'>) {
  const sources = config.testMode
    ? [...config.allowedDomains, ...TEST_MODE_SOURCES]
    : config.allowedDomains;
  return [...new Set(sources)];
}
