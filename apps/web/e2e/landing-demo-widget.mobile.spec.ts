import { expect, test } from '@playwright/test';
import { DEMO_PUBLIC_KEY, openLoaderPanel } from './loader-support';
import { giveVisitorOwnAddress } from './widget-support';

test('RF-WID-11 the panel goes full screen on a phone', async ({ page }) => {
  test.skip(DEMO_PUBLIC_KEY === '', 'the demo organization is not seeded');
  await giveVisitorOwnAddress(page);
  await page.goto('/en');

  const frame = await openLoaderPanel(page, DEMO_PUBLIC_KEY);

  const viewport = page.viewportSize();
  const element = await frame.frameElement();
  await expect
    .poll(() => element.boundingBox())
    .toMatchObject({ x: 0, y: 0, width: viewport?.width, height: viewport?.height });
});
