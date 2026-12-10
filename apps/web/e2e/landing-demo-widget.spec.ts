import { expect, test } from '@playwright/test';
import { CUSTOMER_ORIGIN, openSnippetPage } from './host-page';
import {
  DEMO_PUBLIC_KEY,
  DEMO_QUESTION,
  DEMO_SOURCE_TITLE,
  openLoaderPanel,
} from './loader-support';
import { ANSWERABLE_QUESTION, uploadShippingNote } from './playground-support';
import { expectNoSeriousViolations, locales, themes } from './support';
import { askInEmbed, createConfiguredWidget, giveVisitorOwnAddress } from './widget-support';

test.describe('Phase 4 the widget answers with sources', () => {
  test('on an empty HTML page that only has the installation snippet', async ({
    page,
    request,
  }) => {
    const widget = await createConfiguredWidget(request, ['customer.example']);
    await uploadShippingNote(request);
    await giveVisitorOwnAddress(page);
    await openSnippetPage(page, CUSTOMER_ORIGIN, widget.publicKey);

    const frame = await openLoaderPanel(page, widget.publicKey);
    await askInEmbed(frame, 'en', ANSWERABLE_QUESTION);

    const source = frame.getByRole('button', { name: /shipping\.txt/ });
    await expect(source).toBeVisible();
    await source.focus();
    await page.keyboard.press('Enter');
    await expect(frame.getByRole('dialog', { name: 'shipping.txt' })).toBeVisible();
  });

  test('on the landing with the demo key', async ({ page }) => {
    test.skip(DEMO_PUBLIC_KEY === '', 'the demo organization is not seeded');
    await giveVisitorOwnAddress(page);
    await page.goto('/en');

    const frame = await openLoaderPanel(page, DEMO_PUBLIC_KEY);
    await askInEmbed(frame, 'en', DEMO_QUESTION);

    const source = frame.getByRole('button', { name: new RegExp(DEMO_SOURCE_TITLE) });
    await expect(source).toBeVisible();
    await source.focus();
    await page.keyboard.press('Enter');
    await expect(frame.getByRole('dialog', { name: DEMO_SOURCE_TITLE })).toBeVisible();
  });
});

for (const locale of locales) {
  test.describe(`widget panel accessibility in ${locale}`, () => {
    test.use({ locale: locale === 'pt' ? 'pt-BR' : 'en-US' });

    for (const theme of themes) {
      test(`RNF-07 the open panel on an empty HTML page has no serious axe violations in ${locale} ${theme}`, async ({
        page,
        request,
      }) => {
        await page.emulateMedia({ colorScheme: theme });
        const widget = await createConfiguredWidget(request, ['customer.example']);
        await uploadShippingNote(request);
        await giveVisitorOwnAddress(page);
        await openSnippetPage(page, CUSTOMER_ORIGIN, widget.publicKey);

        const frame = await openLoaderPanel(page, widget.publicKey);
        await askInEmbed(frame, locale, ANSWERABLE_QUESTION);
        await expect(frame.getByRole('button', { name: /shipping\.txt/ })).toBeVisible();

        await expectNoSeriousViolations(page);
      });

      test(`RNF-07 the open panel on the landing has no serious axe violations in ${locale} ${theme}`, async ({
        page,
      }) => {
        test.skip(DEMO_PUBLIC_KEY === '', 'the demo organization is not seeded');
        await page.emulateMedia({ colorScheme: theme });
        await giveVisitorOwnAddress(page);
        await page.goto(`/${locale}`);

        const frame = await openLoaderPanel(page, DEMO_PUBLIC_KEY);
        await askInEmbed(frame, locale, DEMO_QUESTION);
        await expect(
          frame.getByRole('button', { name: new RegExp(DEMO_SOURCE_TITLE) }),
        ).toBeVisible();

        await expectNoSeriousViolations(page);
      });
    }
  });
}
