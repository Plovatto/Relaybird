import { fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import en from '@/messages/en.json';
import pt from '@/messages/pt.json';
import { QuestionScript } from './question-script';

const writeText = vi.fn();

function renderScript(locale: 'en' | 'pt' = 'en') {
  return render(
    <NextIntlClientProvider locale={locale} messages={locale === 'en' ? en : pt}>
      <QuestionScript />
    </NextIntlClientProvider>,
  );
}

describe('QuestionScript', () => {
  beforeEach(() => {
    writeText.mockReset();
    writeText.mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  });

  it('RF-UI-06 lists the three question groups in english with their expected behavior', () => {
    renderScript();

    expect(screen.getAllByRole('heading', { level: 3 }).map((node) => node.textContent)).toEqual([
      en.Demo.groups.answerable.title,
      en.Demo.groups.outOfScope.title,
      en.Demo.groups.manipulation.title,
    ]);
    expect(screen.getByText(en.Demo.groups.answerable.expectation)).toBeInTheDocument();
    expect(screen.getByText(en.Demo.groups.outOfScope.expectation)).toBeInTheDocument();
    expect(screen.getByText(en.Demo.groups.manipulation.expectation)).toBeInTheDocument();
    expect(screen.getAllByRole('button')).toHaveLength(7);
  });

  it('RF-UI-06 lists the three question groups in pt with their expected behavior', () => {
    renderScript('pt');

    expect(screen.getAllByRole('heading', { level: 3 }).map((node) => node.textContent)).toEqual([
      pt.Demo.groups.answerable.title,
      pt.Demo.groups.outOfScope.title,
      pt.Demo.groups.manipulation.title,
    ]);
    expect(screen.getByText(pt.Demo.groups.answerable.questions.q2)).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /^Copiar pergunta/ })).toHaveLength(7);
  });

  it('RF-UI-06 Copy puts the text on the clipboard and announces Copied', async () => {
    renderScript();

    fireEvent.click(
      screen.getByRole('button', {
        name: `Copy question: ${en.Demo.groups.answerable.questions.q1}`,
      }),
    );

    expect(writeText).toHaveBeenCalledWith(en.Demo.groups.answerable.questions.q1);
    expect(await screen.findByRole('status')).toHaveTextContent('Copied');
  });

  it('RF-UI-06 announces a failure when the clipboard is unavailable', async () => {
    writeText.mockRejectedValue(new Error('denied'));
    renderScript();

    fireEvent.click(screen.getAllByRole('button')[0] as HTMLElement);

    expect(await screen.findByText(en.Demo.copyFailed)).toBeInTheDocument();
  });
});
