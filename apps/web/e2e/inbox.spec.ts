import { expect, test } from '@playwright/test';
import {
  API_URL,
  createAccount,
  currentOrganizationId,
  expectNoSeriousViolations,
  locales,
  openPage,
  signIn,
  themes,
  WEB_ORIGIN,
} from './support';
import { createConfiguredWidget } from './widget-support';

const CUSTOMER_ORIGIN = 'https://customer.example';

for (const locale of locales) {
  for (const theme of themes) {
    test(`RF-UI-03 inbox has no serious axe violations in ${locale} ${theme}`, async ({
      page,
      request,
    }) => {
      await signIn(page, await createAccount(request));
      await openPage(page, `/${locale}/app/inbox`, theme);
      await expect(page.getByRole('tablist')).toBeVisible();
      await expectNoSeriousViolations(page);
    });
  }
}

test('RF-HUM-01 claiming a queued conversation moves it between the tabs without a reload', async ({
  page,
  request,
}) => {
  const widget = await createConfiguredWidget(request, ['customer.example']);
  const session = await request.post(`${API_URL}/api/widget/sessions`, {
    headers: { Origin: WEB_ORIGIN },
    data: { publicKey: widget.publicKey, locale: 'en', pageOrigin: CUSTOMER_ORIGIN },
  });
  expect(session.status()).toBe(201);
  const { token } = (await session.json()) as { token: string };
  const headers = {
    Authorization: `Bearer ${token}`,
    'X-Relaybird-Key': widget.publicKey,
    Origin: WEB_ORIGIN,
  };
  const message = await request.post(`${API_URL}/api/widget/messages`, {
    headers,
    data: { content: 'I need a person', clientId: 'e2e-client-1' },
  });
  expect(message.ok()).toBe(true);
  const handoff = await request.post(`${API_URL}/api/widget/handoff`, { headers, data: {} });
  expect([200, 409]).toContain(handoff.status());

  await page.context().addCookies((await request.storageState()).cookies);
  await openPage(page, '/en/app/inbox');
  await expect(page.getByRole('tab', { name: /^Queue\s*, 1 conversation$/ })).toBeVisible();
  await expect(page.getByText('I need a person')).toBeVisible();

  const orgId = await currentOrganizationId(request);
  const queue = await request.get(`${API_URL}/api/orgs/${orgId}/conversations?tab=queue`);
  const { items } = (await queue.json()) as { items: { id: string }[] };
  const claim = await request.post(
    `${API_URL}/api/orgs/${orgId}/conversations/${items[0]?.id}/claim`,
    { headers: { Origin: WEB_ORIGIN } },
  );
  expect(claim.ok()).toBe(true);

  await expect(page.getByRole('tab', { name: /^Queue\s*, 0 conversations$/ })).toBeVisible();
  await expect(page.getByRole('tab', { name: /^Mine\s*, 1 conversation$/ })).toBeVisible();
  await expect(page.getByText('I need a person')).toBeHidden();
});
