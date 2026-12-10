import { expect, test, type APIResponse } from '@playwright/test';
import { locales } from './support';

const NONCE_PATTERN = /'nonce-([^']+)'/;
const SCRIPT_TAG_PATTERN = /<script\b[^>]*>/gi;
const NONCE_ATTRIBUTE_PATTERN = /\snonce="([^"]+)"/i;

function cspOf(response: APIResponse) {
  return response.headers()['content-security-policy'] ?? '';
}

function nonceOf(response: APIResponse) {
  return NONCE_PATTERN.exec(cspOf(response))?.[1];
}

test('SEG-06 every script carries the per-request nonce', async ({ request }) => {
  const first = await request.get('/en/login');
  const second = await request.get('/en/login');

  const nonce = nonceOf(first);
  expect(nonce).toBeTruthy();
  expect(nonceOf(second)).toBeTruthy();
  expect(nonceOf(second)).not.toBe(nonce);

  const scripts = (await first.text()).match(SCRIPT_TAG_PATTERN) ?? [];
  expect(scripts.length).toBeGreaterThan(0);
  for (const script of scripts) {
    expect(NONCE_ATTRIBUTE_PATTERN.exec(script)?.[1]).toBe(nonce);
  }
});

for (const locale of locales) {
  test(`SEG-06 login page in ${locale} logs no CSP violations`, async ({ page }) => {
    const violations: string[] = [];
    page.on('console', (message) => {
      if (/content.security.policy/i.test(message.text())) {
        violations.push(message.text());
      }
    });

    await page.goto(`/${locale}/login`);
    await page.waitForLoadState('load');
    await page.goto(`/${locale}/app`);
    await page.waitForLoadState('load');

    expect(violations).toEqual([]);
  });
}

for (const path of ['/en/login', '/pt/login', '/en/app', '/pt/app']) {
  test(`SEG-07 ${path} sends frame-ancestors none`, async ({ request }) => {
    const response = await request.get(path);
    expect(cspOf(response)).toContain("frame-ancestors 'none'");
  });
}
