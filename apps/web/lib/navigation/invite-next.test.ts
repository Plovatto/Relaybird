import { getInviteNext } from './invite-next';

describe('getInviteNext', () => {
  it('accepts an invite path', () => {
    expect(getInviteNext('/invite/abc_DEF-123')).toBe('/invite/abc_DEF-123');
  });

  it.each([
    undefined,
    '',
    '/app',
    '/invite/',
    '/invite/abc/extra',
    '//evil.com',
    'https://evil.com/invite/abc',
    '/\\evil.com',
    '/invite/abc?x=1',
  ])('rejects %s', (value) => {
    expect(getInviteNext(value)).toBeUndefined();
  });
});
