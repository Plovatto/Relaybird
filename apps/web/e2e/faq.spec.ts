import { expect, test } from '@playwright/test';
import {
  addMember,
  createAccount,
  createFaqEntry,
  expectNoSeriousViolations,
  locales,
  openPage,
  signIn,
  themes,
} from './support';

const PAIR = { question: 'Where is my order?', answer: 'Check the tracking link in your email.' };

const LABELS = {
  en: { add: 'Add question', form: 'Add FAQ pair', delete: /^Delete question/ },
  pt: {
    add: 'Adicionar pergunta',
    form: 'Adicionar pergunta frequente',
    delete: /^Excluir pergunta/,
  },
} as const;

test('RF-DOC-04 owner adds, edits and deletes a FAQ pair', async ({ page, request }) => {
  await signIn(page, await createAccount(request));
  await openPage(page, '/en/app/knowledge?tab=faq');

  await expect(page.getByText('No FAQ pairs yet')).toBeVisible();
  await page.getByRole('button', { name: 'Add question' }).click();
  const form = page.getByRole('form', { name: 'Add FAQ pair' });
  await form.getByLabel('Question', { exact: true }).fill(PAIR.question);
  await form.getByLabel('Answer', { exact: true }).fill(PAIR.answer);
  await expect(form.getByText('18 of 300 characters')).toBeVisible();
  await form.getByRole('button', { name: 'Save' }).click();

  const list = page.getByRole('list', { name: 'FAQ pairs' });
  await expect(list).toContainText(PAIR.question);
  await expect(list).toContainText(PAIR.answer);

  await page.getByRole('button', { name: `Edit question: ${PAIR.question}` }).click();
  const editForm = page.getByRole('form', { name: 'Edit FAQ pair' });
  await editForm.getByLabel('Answer', { exact: true }).fill('It ships within two days.');
  await editForm.getByRole('button', { name: 'Save' }).click();
  await expect(list).toContainText('It ships within two days.');
  await expect(list).not.toContainText(PAIR.answer);

  await page.getByRole('button', { name: `Delete question: ${PAIR.question}` }).click();
  const dialog = page.getByRole('dialog', { name: 'Delete FAQ pair' });
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(list).toContainText(PAIR.question);

  await page.getByRole('button', { name: `Delete question: ${PAIR.question}` }).click();
  await dialog.getByRole('button', { name: 'Delete pair' }).click();
  await expect(page.getByText('No FAQ pairs yet')).toBeVisible();
});

test('RF-DOC-04 the question in the address opens the form pre-filled', async ({
  page,
  request,
}) => {
  await signIn(page, await createAccount(request));
  await openPage(page, '/en/app/knowledge?tab=faq&question=Do%20you%20ship%20abroad%3F');

  const form = page.getByRole('form', { name: 'Add FAQ pair' });
  await expect(form.getByLabel('Question', { exact: true })).toHaveValue('Do you ship abroad?');
  await expect(form.getByLabel('Answer', { exact: true })).toHaveValue('');
});

test('RF-UI-02 an agent sees the FAQ pairs without controls', async ({
  page,
  request,
  playwright,
}) => {
  await createAccount(request);
  await createFaqEntry(request, PAIR);
  const agent = await addMember(playwright, request, 'agent', 'Carla Dias');
  await signIn(page, agent);
  await openPage(page, '/en/app/knowledge?tab=faq');

  await expect(page.getByRole('list', { name: 'FAQ pairs' })).toContainText(PAIR.question);
  await expect(page.getByRole('button', { name: 'Add question' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^Edit question/ })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^Delete question/ })).toHaveCount(0);
});

for (const locale of locales) {
  for (const theme of themes) {
    test(`RNF-07 FAQ tab with the form and the dialog open has no serious axe violations in ${locale} ${theme}`, async ({
      page,
      request,
    }) => {
      const labels = LABELS[locale];
      await signIn(page, await createAccount(request));
      await createFaqEntry(request, PAIR);
      await openPage(page, `/${locale}/app/knowledge?tab=faq`, theme);

      await page.getByRole('button', { name: labels.add }).click();
      await expect(page.getByRole('form', { name: labels.form })).toBeVisible();
      await expectNoSeriousViolations(page);

      await page.getByRole('button', { name: labels.delete }).click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await expectNoSeriousViolations(page);
    });
  }
}
