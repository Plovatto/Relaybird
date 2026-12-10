import { safeSiteUrl } from '../src/site-url';

describe('safeSiteUrl', () => {
  it('keeps the origin of an http or https address', () => {
    expect(safeSiteUrl('https://relaybird.example/some/path')).toBe('https://relaybird.example');
    expect(safeSiteUrl('http://localhost:3000')).toBe('http://localhost:3000');
  });

  it('drops anything else so the badge never links to a script', () => {
    expect(safeSiteUrl(undefined)).toBeUndefined();
    expect(safeSiteUrl('')).toBeUndefined();
    expect(safeSiteUrl('not a url')).toBeUndefined();
    expect(safeSiteUrl('javascript:alert(1)')).toBeUndefined();
    expect(safeSiteUrl('data:text/html,hi')).toBeUndefined();
  });
});
