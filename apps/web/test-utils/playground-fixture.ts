import type { PlaygroundResult } from '@/lib/api/assistant';

export function buildPlaygroundResult(overrides: Partial<PlaygroundResult> = {}): PlaygroundResult {
  return {
    outcome: 'answered',
    answer: 'Orders ship within two business days. [1]',
    handoff: false,
    standaloneQuestion: 'When do orders ship?',
    chunks: [
      {
        ordinal: 1,
        chunkId: 'chunk-1',
        documentId: 'doc-1',
        documentTitle: 'handbook.txt',
        sourceUrl: null,
        content: 'Orders ship within two business days.',
        score: 0.82,
        passedThreshold: true,
      },
      {
        ordinal: 2,
        chunkId: 'chunk-2',
        documentId: 'doc-2',
        documentTitle: 'Returns policy',
        sourceUrl: 'https://example.com/returns',
        content: 'Returns are accepted for thirty days.',
        score: 0.41,
        passedThreshold: false,
      },
    ],
    citations: [
      {
        ordinal: 1,
        chunkId: 'chunk-1',
        documentId: 'doc-1',
        title: 'handbook.txt',
        sourceUrl: null,
        snippet: 'Orders ship within two business days.',
        score: 0.82,
      },
    ],
    threshold: 0.65,
    timings: { rewriteMs: 0, searchMs: 12, generationMs: 340, totalMs: 360 },
    model: 'fake-chat',
    quota: { used: 3, limit: 100 },
    ...overrides,
  };
}
