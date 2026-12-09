import { createTranslator } from 'next-intl';
import en from '@/messages/en.json';
import pt from '@/messages/pt.json';

function citationLabel(locale: 'en' | 'pt', count: number) {
  const translate = createTranslator({
    locale,
    messages: locale === 'en' ? en : pt,
    namespace: 'Knowledge',
  } as never) as (key: string, values: { count: number }) => string;
  return translate('citationCount', { count });
}

describe('citation count messages', () => {
  it.each([
    [0, 'Not cited yet'],
    [1, 'Cited once'],
    [2, 'Cited 2 times'],
  ])('RF-DOC-13 en renders %i as "%s"', (count, expected) => {
    expect(citationLabel('en', count)).toBe(expected);
  });

  it.each([
    [0, 'Ainda não citado'],
    [1, 'Citado 1 vez'],
    [3, 'Citado 3 vezes'],
  ])('RF-DOC-13 pt renders %i as "%s"', (count, expected) => {
    expect(citationLabel('pt', count)).toBe(expected);
  });
});
