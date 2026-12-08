import { securityHeaders } from './headers';

function headerValue(key: string) {
  return securityHeaders.find((header) => header.key === key)?.value;
}

describe('securityHeaders', () => {
  it('SEG-06 sends HSTS for one year including subdomains', () => {
    expect(headerValue('Strict-Transport-Security')).toBe('max-age=31536000; includeSubDomains');
  });

  it('SEG-06 sends a restrictive Permissions-Policy', () => {
    const policy = headerValue('Permissions-Policy') ?? '';

    for (const feature of ['camera', 'microphone', 'geolocation', 'payment', 'usb']) {
      expect(policy).toContain(`${feature}=()`);
    }
  });

  it('SEG-06 sends Referrer-Policy strict-origin-when-cross-origin', () => {
    expect(headerValue('Referrer-Policy')).toBe('strict-origin-when-cross-origin');
  });

  it('SEG-06 sends X-Content-Type-Options nosniff', () => {
    expect(headerValue('X-Content-Type-Options')).toBe('nosniff');
  });
});
