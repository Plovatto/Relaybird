import { expect, type Frame, type Page } from '@playwright/test';

export const DEMO_PUBLIC_KEY = process.env.NEXT_PUBLIC_DEMO_PUBLIC_KEY ?? '';
export const DEMO_QUESTION =
  'Fernwood Plant Studio delivers plants by our own van in the Portland area and ships selected plants across the United States.';
export const DEMO_SOURCE_TITLE = 'Delivery and pickup';

export async function openLoaderPanel(page: Page, publicKey: string): Promise<Frame> {
  await page.waitForFunction(() => Reflect.has(window, 'Relaybird'));
  await page.evaluate(() => {
    const api: unknown = Reflect.get(window, 'Relaybird');
    if (typeof api === 'object' && api !== null) {
      Reflect.apply(Reflect.get(api, 'open') as () => void, api, []);
    }
  });
  const embedPath = `/embed/${publicKey}`;
  await expect
    .poll(() => page.frames().some((frame) => frame.url().includes(embedPath)))
    .toBe(true);
  const frame = page.frames().find((candidate) => candidate.url().includes(embedPath));
  if (!frame) {
    throw new Error('the widget frame is not attached');
  }
  return frame;
}
