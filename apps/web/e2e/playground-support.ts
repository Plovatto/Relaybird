import type { APIRequestContext, Page } from '@playwright/test';
import { type locales, uploadDocument, waitForDocumentStatus } from './support';

export const SHIPPING_SENTENCE = 'Orders ship within two business days.';
export const ANSWERABLE_QUESTION = 'Do orders ship within two business days?';
export const UNRELATED_QUESTION = 'What is the weather like on Mars today?';

export const PLAYGROUND_LABELS = {
  en: {
    question: 'Question',
    ask: 'Ask',
    chunks: 'Retrieved chunks',
    answered: 'Answered',
    marker: /Source: shipping\.txt/,
  },
  pt: {
    question: 'Pergunta',
    ask: 'Perguntar',
    chunks: 'Trechos recuperados',
    answered: 'Respondida',
    marker: /Fonte: shipping\.txt/,
  },
} as const;

export async function uploadShippingNote(request: APIRequestContext) {
  const document = await uploadDocument(request, {
    name: 'shipping.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from(SHIPPING_SENTENCE),
  });
  await waitForDocumentStatus(request, document, 'ready');
}

export async function askQuestion(page: Page, locale: (typeof locales)[number], question: string) {
  const labels = PLAYGROUND_LABELS[locale];
  await page.getByLabel(labels.question, { exact: true }).fill(question);
  await page.getByRole('button', { name: labels.ask }).click();
}
