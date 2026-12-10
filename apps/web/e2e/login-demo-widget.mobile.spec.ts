import { expect, test } from '@playwright/test';
import { demoPublicKey, openLoaderPanel } from './loader-support';
import { giveVisitorOwnAddress } from './widget-support';

test('RF-WID-11 the panel goes full screen on a phone', async ({ page }) => {
  const publicKey = demoPublicKey();
  await giveVisitorOwnAddress(page);
  await page.goto('/en/login');

  const frame = await openLoaderPanel(page, publicKey);

  const viewport = page.viewportSize();
  const element = await frame.frameElement();
  await expect
    .poll(() => element.boundingBox())
    .toMatchObject({ x: 0, y: 0, width: viewport?.width, height: viewport?.height });
});
