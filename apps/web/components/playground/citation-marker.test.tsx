import { fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import en from '@/messages/en.json';
import pt from '@/messages/pt.json';
import { CitationMarker, type Citation } from './citation-marker';

function buildCitation(overrides: Partial<Citation> = {}): Citation {
  return {
    ordinal: 1,
    chunkId: 'chunk-1',
    documentId: 'doc-1',
    title: 'Returns policy',
    sourceUrl: 'https://example.com/returns',
    snippet: 'Returns are accepted for thirty days after delivery.',
    score: 0.82,
    ...overrides,
  };
}

function renderMarker(citation: Citation) {
  return render(
    <NextIntlClientProvider locale="en" messages={en}>
      <p>
        See the policy
        <CitationMarker citation={citation} />
      </p>
    </NextIntlClientProvider>,
  );
}

const marker = () => screen.getByRole('button', { name: /Source: Returns policy/ });

describe('CitationMarker', () => {
  it('RF-AI-08 a citation marker opens its source with title and snippet', () => {
    renderMarker(buildCitation());
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(marker()).toHaveAttribute('aria-expanded', 'false');
    expect(marker()).toHaveTextContent('[1]');

    fireEvent.click(marker());

    const popover = screen.getByRole('dialog', { name: 'Returns policy' });
    expect(popover).toHaveTextContent('Returns are accepted for thirty days after delivery.');
    expect(marker()).toHaveAttribute('aria-expanded', 'true');
    expect(marker()).toHaveAttribute('aria-controls', popover.id);
  });

  it('RF-AI-08 the source link opens https addresses in a new tab with a safe rel', () => {
    renderMarker(buildCitation());

    fireEvent.click(marker());

    const link = screen.getByRole('link', { name: /Open source/ });
    expect(link).toHaveAttribute('href', 'https://example.com/returns');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer nofollow');
    expect(link).toHaveFocus();
  });

  it.each([
    ['null', null],
    ['http', 'http://example.com/returns'],
    ['javascript', 'javascript:alert(1)'],
    ['data', 'data:text/html,hello'],
    ['not a url', 'returns policy'],
  ])('SEG-06 a %s source address gets no link in the popover', (_name, sourceUrl) => {
    renderMarker(buildCitation({ sourceUrl }));

    fireEvent.click(marker());

    expect(screen.getByRole('dialog', { name: 'Returns policy' })).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('RF-AI-08 Escape closes the popover and returns focus to the marker', () => {
    renderMarker(buildCitation());
    fireEvent.click(marker());
    expect(screen.getByRole('link', { name: /Open source/ })).toHaveFocus();

    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(marker()).toHaveFocus();
    expect(marker()).toHaveAttribute('aria-expanded', 'false');
  });

  it('RF-AI-08 Escape on the marker closes a popover that has no link', () => {
    renderMarker(buildCitation({ sourceUrl: null }));
    marker().focus();
    fireEvent.click(marker());

    fireEvent.keyDown(marker(), { key: 'Escape' });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(marker()).toHaveFocus();
  });

  it('RF-AI-08 clicking the marker again or outside closes the popover', () => {
    renderMarker(buildCitation());
    fireEvent.click(marker());

    fireEvent.click(marker());
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    fireEvent.click(marker());
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('RNF-08 labels the marker and the source link in Portuguese', () => {
    render(
      <NextIntlClientProvider locale="pt" messages={pt}>
        <p>
          <CitationMarker citation={buildCitation()} />
        </p>
      </NextIntlClientProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: /Fonte: Returns policy/ }));

    expect(screen.getByRole('link', { name: /Abrir fonte/ })).toBeInTheDocument();
  });
});
