import fc from 'fast-check';
import { render, screen } from '@testing-library/react';
import { SafeMarkdown } from './safe-markdown';

const ALLOWED_TAGS = new Set(['DIV', 'P', 'BR', 'STRONG', 'EM', 'A', 'UL', 'OL', 'LI', 'SPAN']);

describe('SafeMarkdown', () => {
  it('SEG-06 renders bold, italic and line breaks inside a paragraph', () => {
    const { container } = render(<SafeMarkdown text={'a **b** *c*\nnext'} />);
    expect(container.querySelectorAll('p')).toHaveLength(1);
    expect(container.querySelector('strong')?.textContent).toBe('b');
    expect(container.querySelector('em')?.textContent).toBe('c');
    expect(container.querySelectorAll('br')).toHaveLength(1);
  });

  it('SEG-06 renders paragraphs and ordered and unordered lists', () => {
    const { container } = render(<SafeMarkdown text={'one\n\ntwo\n\n- a\n- b\n\n2. c\n3. d'} />);
    expect(container.querySelectorAll('p')).toHaveLength(2);
    expect(container.querySelectorAll('ul > li')).toHaveLength(2);
    const ordered = container.querySelector('ol');
    expect(ordered?.getAttribute('start')).toBe('2');
    expect(ordered?.querySelectorAll('li')).toHaveLength(2);
  });

  it('SEG-06 raw HTML renders as text', () => {
    const { container } = render(
      <SafeMarkdown text={'<script>alert(1)</script>\n\n<img src=x onerror=alert(1)>'} />,
    );
    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('img')).toBeNull();
    expect(container.textContent).toContain('<script>alert(1)</script>');
    expect(container.textContent).toContain('<img src=x onerror=alert(1)>');
  });

  it('SEG-06 javascript: and http: links render as text', () => {
    const { container } = render(
      <SafeMarkdown text={'[a](javascript:alert(1)) [b](http://example.com)'} />,
    );
    expect(container.querySelector('a')).toBeNull();
    expect(container.textContent).toContain('[b](http://example.com)');
  });

  it('SEG-06 https links open in a new tab without referrer or ranking', () => {
    render(<SafeMarkdown text="[docs](https://example.com/docs)" />);
    const link = screen.getByRole('link', { name: 'docs' });
    expect(link.getAttribute('href')).toBe('https://example.com/docs');
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer nofollow');
  });

  it('SEG-06 citation markers call renderCitation with the number', () => {
    const renderCitation = vi.fn((index: number) => <sup data-testid="cite">{index}</sup>);
    render(<SafeMarkdown text="Fact [2] and more [15]." renderCitation={renderCitation} />);
    expect(renderCitation).toHaveBeenCalledWith(2);
    expect(renderCitation).toHaveBeenCalledWith(15);
    expect(screen.getAllByTestId('cite').map((node) => node.textContent)).toEqual(['2', '15']);
  });

  it('SEG-06 invalid citation markers stay text', () => {
    const renderCitation = vi.fn(() => <sup>x</sup>);
    const { container } = render(
      <SafeMarkdown text="[x] [99999999999]" renderCitation={renderCitation} />,
    );
    expect(renderCitation).not.toHaveBeenCalled();
    expect(container.textContent).toBe('[x] [99999999999]');
  });

  it('SEG-06 citations without a callback stay as plain markers', () => {
    const { container } = render(<SafeMarkdown text="Fact [3]." />);
    expect(container.textContent).toBe('Fact [3].');
  });

  it('SEG-06 random strings never throw and never render an element outside the allow-list', () => {
    const fragments = fc.constantFrom(
      '<script>',
      '<img onerror=x>',
      '**',
      '*',
      '[1]',
      '[a](https://x.io)',
      '[a](javascript:x)',
      '- ',
      '1. ',
      '\n',
      '\n\n',
      'text',
    );
    fc.assert(
      fc.property(
        fc.oneof(
          fc.string({ maxLength: 200 }),
          fc.array(fragments, { maxLength: 30 }).map((parts) => parts.join('')),
        ),
        (input) => {
          const { container, unmount } = render(
            <SafeMarkdown text={input} renderCitation={(index) => <span>{index}</span>} />,
          );
          for (const element of container.querySelectorAll('*')) {
            expect(ALLOWED_TAGS.has(element.tagName)).toBe(true);
          }
          for (const anchor of container.querySelectorAll('a')) {
            expect(anchor.getAttribute('href')?.startsWith('https://')).toBe(true);
          }
          unmount();
        },
      ),
      { numRuns: 100 },
    );
  });
});
