import { getInviteNext, getLoginPath, safeNext } from './safe-next';

describe('safeNext', () => {
  it.each(['/app/x', '/invite/abc', '/app', '/app/conversations/42'])('accepts %s', (value) => {
    expect(safeNext(value)).toBe(value);
  });

  it.each([
    undefined,
    '',
    '/',
    '//evil.com',
    'https://evil.com',
    'javascript:alert(1)',
    '/\\evil',
    '/\\evil.com',
    '/app/../../evil',
    '/app\\x',
    'app/x',
    '/%2F%2Fevil.com',
    '/app?next=//evil.com',
    '/app#frag',
  ])('rejects %s', (value) => {
    expect(safeNext(value)).toBeUndefined();
  });
});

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

describe('getLoginPath', () => {
  it('RF-ORG-02 carries the current path as an encoded next', () => {
    expect(getLoginPath('/app/settings/organization')).toBe(
      '/login?next=%2Fapp%2Fsettings%2Forganization',
    );
  });

  it('drops an unsafe path', () => {
    expect(getLoginPath('//evil.com')).toBe('/login');
  });
});
