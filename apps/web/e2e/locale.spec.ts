import { expect, test } from '@playwright/test';

const cases: { name: string; headers: Record<string, string>; expected: string }[] = [
  { name: 'without Accept-Language', headers: {}, expected: '/en' },
  {
    name: 'with Accept-Language pt',
    headers: { 'accept-language': 'pt-BR,pt;q=0.9' },
    expected: '/pt',
  },
  {
    name: 'with Accept-Language en',
    headers: { 'accept-language': 'en-US,en;q=0.9' },
    expected: '/en',
  },
];

for (const { name, headers, expected } of cases) {
  test(`root redirects to ${expected} ${name}`, async ({ request, baseURL }) => {
    const response = await request.get('/', { headers, maxRedirects: 0 });

    expect(response.status()).toBeGreaterThanOrEqual(300);
    expect(response.status()).toBeLessThan(400);
    const location = response.headers()['location'] ?? '';
    expect(new URL(location, baseURL).pathname).toBe(expected);
  });
}
