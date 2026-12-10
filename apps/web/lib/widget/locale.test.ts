import { pickEmbedLocale } from './locale';

describe('pickEmbedLocale', () => {
  it('RF-WID-10 picks Portuguese from the browser language', () => {
    expect(pickEmbedLocale('pt-BR,pt;q=0.9,en;q=0.8', 'en')).toBe('pt');
  });

  it('RF-WID-10 picks English from the browser language', () => {
    expect(pickEmbedLocale('en-US,en;q=0.9', 'pt')).toBe('en');
  });

  it('RF-WID-10 follows the q order and not the position', () => {
    expect(pickEmbedLocale('en;q=0.4, pt;q=0.9', 'en')).toBe('pt');
    expect(pickEmbedLocale('fr, en;q=0.4, pt;q=0.4', 'pt')).toBe('en');
  });

  it('RF-WID-10 skips unsupported languages and refused ones', () => {
    expect(pickEmbedLocale('fr-FR,de;q=0.9,pt;q=0.5', 'en')).toBe('pt');
    expect(pickEmbedLocale('pt;q=0,en;q=0.2', 'pt')).toBe('en');
  });

  it('RF-WID-10 falls back to the organization default', () => {
    expect(pickEmbedLocale(null, 'pt')).toBe('pt');
    expect(pickEmbedLocale('', 'en')).toBe('en');
    expect(pickEmbedLocale('fr,de;q=0.8,*;q=0.1', 'pt')).toBe('pt');
    expect(pickEmbedLocale('pt;q=abc,;q=1', 'en')).toBe('en');
  });

  it('RF-WID-10 ignores an oversized header', () => {
    expect(pickEmbedLocale(`${'x'.repeat(1001)},pt`, 'en')).toBe('en');
  });
});
