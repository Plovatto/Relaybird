import { expect, test } from '@playwright/test';
import { CUSTOMER_ORIGIN, openHostPage } from './host-page';
import { ANSWERABLE_QUESTION, SHIPPING_SENTENCE, uploadShippingNote } from './playground-support';
import { expectNoSeriousViolations, locales, themes } from './support';
import {
  askInEmbed,
  createConfiguredWidget,
  giveVisitorOwnAddress,
  receivedMessages,
} from './widget-support';

const SOCKET_CHUNK = /\/embed-[\w-]+\.js$/;

test('RF-WID-05 the visitor gets an answer with a source on an allowed page', async ({
  page,
  request,
}) => {
  const widget = await createConfiguredWidget(request, ['customer.example']);
  await uploadShippingNote(request);
  await giveVisitorOwnAddress(page);
  await openHostPage(page, CUSTOMER_ORIGIN, widget.publicKey);
  const embed = page.frameLocator('#relaybird');
  await expect(embed.getByRole('heading', { level: 1, name: widget.assistantName })).toBeVisible();
  const chunk = page.waitForResponse(
    (response) => SOCKET_CHUNK.test(new URL(response.url()).pathname) && response.ok(),
  );

  await askInEmbed(embed, 'en', ANSWERABLE_QUESTION);

  await chunk;
  await expect(embed.getByText(ANSWERABLE_QUESTION, { exact: true })).toBeVisible();
  const source = embed.getByRole('button', { name: /shipping\.txt/ });
  await expect(source).toBeVisible();
  await source.click();
  const popover = embed.getByRole('dialog', { name: 'shipping.txt' });
  await expect(popover).toContainText(SHIPPING_SENTENCE);

  await page.keyboard.press('Escape');

  await expect(popover).toHaveCount(0);
  await expect(source).toBeFocused();
  expect(await receivedMessages(page)).not.toContainEqual({ source: 'relaybird', type: 'close' });
});

test('RF-WID-04 a reloaded page restores the conversation without a new session', async ({
  page,
  request,
}) => {
  const widget = await createConfiguredWidget(request, ['customer.example']);
  await uploadShippingNote(request);
  await giveVisitorOwnAddress(page);
  await openHostPage(page, CUSTOMER_ORIGIN, widget.publicKey);
  await askInEmbed(page.frameLocator('#relaybird'), 'en', ANSWERABLE_QUESTION);
  await expect(
    page.frameLocator('#relaybird').getByRole('button', { name: /shipping\.txt/ }),
  ).toBeVisible();
  const sessions: string[] = [];
  page.on('request', (outgoing) => {
    if (outgoing.url().endsWith('/api/widget/sessions')) {
      sessions.push(outgoing.url());
    }
  });

  await openHostPage(page, CUSTOMER_ORIGIN, widget.publicKey);

  const embed = page.frameLocator('#relaybird');
  await expect(embed.getByText(ANSWERABLE_QUESTION, { exact: true })).toBeVisible();
  await expect(embed.getByRole('button', { name: /shipping\.txt/ })).toBeVisible();
  expect(sessions).toEqual([]);
});

for (const locale of locales) {
  test.describe(`embed chat accessibility in ${locale}`, () => {
    test.use({ locale: locale === 'pt' ? 'pt-BR' : 'en-US' });

    for (const theme of themes) {
      test(`RNF-07 an answer with an open source has no serious axe violations in ${locale} ${theme}`, async ({
        page,
        request,
      }) => {
        await page.emulateMedia({ colorScheme: theme });
        const widget = await createConfiguredWidget(request, ['customer.example']);
        await uploadShippingNote(request);
        await giveVisitorOwnAddress(page);
        await page.goto(`/embed/${widget.publicKey}`);

        await askInEmbed(page, locale, ANSWERABLE_QUESTION);
        const source = page.getByRole('button', { name: /shipping\.txt/ });
        await expect(source).toBeVisible();
        await source.click();

        await expect(page.getByRole('dialog', { name: 'shipping.txt' })).toBeVisible();
        await expectNoSeriousViolations(page);
      });
    }
  });
}
