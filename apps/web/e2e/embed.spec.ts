import { gzipSync } from 'node:zlib';
import { expect, test } from '@playwright/test';
import { expectNoSeriousViolations, locales, themes, WEB_ORIGIN } from './support';
import {
  CUSTOMER_ORIGIN,
  createConfiguredWidget,
  cspDirective,
  isCloseMessage,
  OTHER_ORIGIN,
  postToEmbed,
  receivedMessages,
  serveHostPage,
  UNKNOWN_PUBLIC_KEY,
} from './widget-support';

const JS_BUDGET_BYTES = 100 * 1024;
const BLOCKED_FRAME_SETTLE_MS = 1500;
const DESKTOP_SCREEN_WIDTH = 1280;

test('RF-WID-02 an allowed page frames the embed and the panel shows the assistant', async ({
  page,
  request,
}) => {
  const widget = await createConfiguredWidget(request, ['customer.example']);
  await serveHostPage(page, CUSTOMER_ORIGIN, widget.publicKey);

  await page.goto(`${CUSTOMER_ORIGIN}/`);

  const embed = page.frameLocator('#relaybird');
  await expect(embed.getByRole('heading', { level: 1, name: widget.assistantName })).toBeVisible();
  await expect(embed.getByText(widget.organizationName, { exact: true })).toBeVisible();
});

test('SEG-07 a page outside the allowed domains cannot frame the embed', async ({
  page,
  request,
}) => {
  const widget = await createConfiguredWidget(request, ['customer.example']);
  await serveHostPage(page, OTHER_ORIGIN, widget.publicKey);

  await page.goto(`${OTHER_ORIGIN}/`);
  await page.waitForLoadState('load');

  await expect(page.locator('#relaybird')).toBeVisible();
  await page.waitForTimeout(BLOCKED_FRAME_SETTLE_MS);
  expect(await receivedMessages(page)).toEqual([]);
});

test('SEG-07 the embed CSP lists only the allowed domains and the response is private', async ({
  request,
}) => {
  const widget = await createConfiguredWidget(request, ['customer.example', '*.shop.example']);

  const response = await request.get(`${WEB_ORIGIN}/embed/${widget.publicKey}`);
  const csp = response.headers()['content-security-policy'];

  expect(response.status()).toBe(200);
  expect(cspDirective(csp, 'frame-ancestors')).toBe(
    'frame-ancestors customer.example *.shop.example',
  );
  expect(csp).not.toContain('other.example');
  expect(response.headers()['cache-control']).toContain('no-store');
  expect(response.headers()['x-robots-tag']).toContain('noindex');
});

test('PRIV-03 the embed response sets no cookie', async ({ request }) => {
  const widget = await createConfiguredWidget(request, ['customer.example']);

  const response = await request.get(`${WEB_ORIGIN}/embed/${widget.publicKey}`, {
    headers: { 'accept-language': 'pt-BR' },
  });

  expect(response.headers()['set-cookie']).toBeUndefined();
  expect(response.url()).toBe(`${WEB_ORIGIN}/embed/${widget.publicKey}`);
});

test('SEG-07 test mode lets localhost frame the embed', async ({ request }) => {
  const widget = await createConfiguredWidget(request, ['customer.example'], true);

  const response = await request.get(`${WEB_ORIGIN}/embed/${widget.publicKey}`);

  expect(cspDirective(response.headers()['content-security-policy'], 'frame-ancestors')).toBe(
    'frame-ancestors customer.example http://localhost:* http://127.0.0.1:*',
  );
});

test('RN-19 an unknown key renders the unavailable page that anyone can frame', async ({
  page,
  request,
}) => {
  const response = await request.get(`${WEB_ORIGIN}/embed/${UNKNOWN_PUBLIC_KEY}`);
  expect(cspDirective(response.headers()['content-security-policy'], 'frame-ancestors')).toBe(
    'frame-ancestors *',
  );
  expect(response.headers()['x-robots-tag']).toContain('noindex');

  await page.goto(`/embed/${UNKNOWN_PUBLIC_KEY}`);

  await expect(page.getByRole('heading', { name: 'Chat unavailable' })).toBeVisible();
  await expect(page.getByRole('textbox')).toHaveCount(0);
  await expectNoSeriousViolations(page);
});

test('RF-WID-03 the embed answers the loader handshake and talks only to its parent', async ({
  page,
  request,
}) => {
  const widget = await createConfiguredWidget(request, ['customer.example']);
  await serveHostPage(page, CUSTOMER_ORIGIN, widget.publicKey);
  await page.addInitScript((width) => {
    Object.defineProperty(window.screen, 'width', { value: width });
  }, DESKTOP_SCREEN_WIDTH);
  await page.goto(`${CUSTOMER_ORIGIN}/`);
  const embed = page.frameLocator('#relaybird');
  await expect(embed.getByRole('heading', { level: 1 })).toBeVisible();

  await expect
    .poll(() => receivedMessages(page))
    .toEqual(
      expect.arrayContaining([
        { source: 'relaybird', type: 'ready' },
        { source: 'relaybird', type: 'resize', mode: 'panel' },
      ]),
    );

  await postToEmbed(page, { source: 'relaybird', type: 'open' });
  await expect(embed.getByRole('textbox', { name: 'Your message' })).toBeFocused();

  await embed.getByRole('button', { name: 'Close chat' }).click();
  await embed.getByRole('textbox', { name: 'Your message' }).focus();
  await page.keyboard.press('Escape');
  await expect
    .poll(async () => (await receivedMessages(page)).filter(isCloseMessage).length)
    .toBe(2);
});

test('RNF-06 the embed page loads at most 100 KB of gzipped JavaScript', async ({
  page,
  request,
}) => {
  const widget = await createConfiguredWidget(request, ['customer.example']);
  const scripts: Promise<number>[] = [];
  page.on('response', (response) => {
    if (response.request().resourceType() === 'script') {
      scripts.push(response.body().then((body) => gzipSync(body).length));
    }
  });

  await page.goto(`/embed/${widget.publicKey}`);
  await page.waitForLoadState('networkidle');

  const sizes = await Promise.all(scripts);
  expect(sizes.length).toBeGreaterThan(0);
  expect(sizes.reduce((sum, size) => sum + size, 0)).toBeLessThanOrEqual(JS_BUDGET_BYTES);
});

for (const locale of locales) {
  test.describe(`embed accessibility in ${locale}`, () => {
    test.use({ locale: locale === 'pt' ? 'pt-BR' : 'en-US' });

    for (const theme of themes) {
      test(`RNF-07 the embed shell has no serious axe violations in ${locale} ${theme}`, async ({
        page,
        request,
      }) => {
        await page.emulateMedia({ colorScheme: theme });
        const widget = await createConfiguredWidget(request, ['customer.example']);

        await page.goto(`/embed/${widget.publicKey}`);

        await expect(page.locator('html')).toHaveAttribute(
          'lang',
          locale === 'pt' ? 'pt-BR' : 'en',
        );
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        await expectNoSeriousViolations(page);
      });
    }

    test(`RF-WID-10 the embed follows the browser language in ${locale}`, async ({
      page,
      request,
    }) => {
      const widget = await createConfiguredWidget(request, ['customer.example']);

      await page.goto(`/embed/${widget.publicKey}`);

      const label = locale === 'pt' ? 'Sua mensagem' : 'Your message';
      const notice =
        locale === 'pt'
          ? 'Não compartilhe dados sensíveis. Respostas geradas por IA.'
          : 'Do not share sensitive data. Answers are generated by AI.';
      await expect(page.getByRole('textbox', { name: label })).toBeVisible();
      await expect(page.getByText(notice)).toBeVisible();
    });
  });
}
