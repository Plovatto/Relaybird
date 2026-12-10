import fc from 'fast-check';
import { parseMarkdown, type InlineNode } from '../src/markdown/parse';

describe('parseMarkdown', () => {
  it('SEG-06 splits paragraphs on blank lines and joins lines with breaks', () => {
    expect(parseMarkdown('one\ntwo\n\nthree')).toEqual([
      {
        type: 'paragraph',
        children: [
          { type: 'text', value: 'one' },
          { type: 'break' },
          { type: 'text', value: 'two' },
        ],
      },
      { type: 'paragraph', children: [{ type: 'text', value: 'three' }] },
    ]);
  });

  it('SEG-06 parses bold and italic', () => {
    expect(parseMarkdown('a **b** and *c*')).toEqual([
      {
        type: 'paragraph',
        children: [
          { type: 'text', value: 'a ' },
          { type: 'bold', children: [{ type: 'text', value: 'b' }] },
          { type: 'text', value: ' and ' },
          { type: 'italic', children: [{ type: 'text', value: 'c' }] },
        ],
      },
    ]);
  });

  it('SEG-06 parses unordered and ordered lists', () => {
    expect(parseMarkdown('- a\n* b\n\n3. c\n4) d')).toEqual([
      {
        type: 'unordered-list',
        items: [[{ type: 'text', value: 'a' }], [{ type: 'text', value: 'b' }]],
      },
      {
        type: 'ordered-list',
        start: 3,
        items: [[{ type: 'text', value: 'c' }], [{ type: 'text', value: 'd' }]],
      },
    ]);
  });

  it('SEG-06 keeps raw HTML as text', () => {
    expect(parseMarkdown('<script>alert(1)</script>')).toEqual([
      { type: 'paragraph', children: [{ type: 'text', value: '<script>alert(1)</script>' }] },
    ]);
  });

  it('SEG-06 only https links become links', () => {
    expect(parseMarkdown('[ok](https://example.com/a?b=1)')).toEqual([
      {
        type: 'paragraph',
        children: [
          {
            type: 'link',
            href: 'https://example.com/a?b=1',
            children: [{ type: 'text', value: 'ok' }],
          },
        ],
      },
    ]);
    for (const bad of [
      '[x](javascript:alert(1))',
      '[x](http://example.com)',
      '[x](data:text/html,hi)',
      '[x](https://user:pass@example.com)',
      '[x](//example.com)',
    ]) {
      const [block] = parseMarkdown(bad);
      expect(JSON.stringify(block)).not.toContain('"type":"link"');
    }
  });

  it('SEG-06 citation markers accept one to three digits and a positive value', () => {
    expect(parseMarkdown('a [2][123]')).toEqual([
      {
        type: 'paragraph',
        children: [
          { type: 'text', value: 'a ' },
          { type: 'citation', index: 2 },
          { type: 'citation', index: 123 },
        ],
      },
    ]);
    for (const text of ['[x]', '[99999999999]', '[1234]', '[0]', '[-1]', '[01]']) {
      expect(parseMarkdown(text)).toEqual([
        { type: 'paragraph', children: [{ type: 'text', value: text }] },
      ]);
    }
  });

  it('SEG-06 returns no blocks for empty or blank input', () => {
    expect(parseMarkdown('')).toEqual([]);
    expect(parseMarkdown('  \n\n ')).toEqual([]);
  });

  it('SEG-06 random strings never throw and only produce allow-listed nodes', () => {
    const blockTypes = new Set(['paragraph', 'unordered-list', 'ordered-list']);
    const inlineTypes = new Set(['text', 'break', 'bold', 'italic', 'link', 'citation']);
    const checkInline = (nodes: readonly InlineNode[]): void => {
      for (const node of nodes) {
        expect(inlineTypes.has(node.type)).toBe(true);
        if (node.type === 'link') {
          expect(node.href.startsWith('https://')).toBe(true);
        }
        if ('children' in node) checkInline(node.children);
      }
    };
    const alphabet = fc.constantFrom(
      '*',
      '[',
      ']',
      '(',
      ')',
      '-',
      '1',
      '.',
      ' ',
      '\n',
      '<',
      'a',
      ':',
      '/',
      'https://x.io',
    );
    fc.assert(
      fc.property(
        fc.oneof(
          fc.string({ maxLength: 200 }),
          fc.array(alphabet, { maxLength: 80 }).map((p) => p.join('')),
        ),
        (input) => {
          const blocks = parseMarkdown(input);
          for (const block of blocks) {
            expect(blockTypes.has(block.type)).toBe(true);
            if (block.type === 'paragraph') checkInline(block.children);
            else for (const item of block.items) checkInline(item);
          }
        },
      ),
      { numRuns: 300 },
    );
  });

  it('SEG-06 handles long hostile input in linear time', () => {
    const input = '**'.repeat(20000) + '['.repeat(20000) + '* a '.repeat(20000);
    const started = performance.now();
    parseMarkdown(input);
    expect(performance.now() - started).toBeLessThan(2000);
  });
});
