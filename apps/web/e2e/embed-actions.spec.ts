import { expect, type FrameLocator, type Locator, type Page, test } from '@playwright/test';
import { CUSTOMER_ORIGIN, openHostPage } from './host-page';
import { ANSWERABLE_QUESTION, UNRELATED_QUESTION, uploadShippingNote } from './playground-support';
import { expectNoSeriousViolations, locales, themes } from './support';
import { askInEmbed, createConfiguredWidget, giveVisitorOwnAddress } from './widget-support';

const LABELS = {
  en: {
    helpful: 'Helpful',
    talk: 'Talk to a person',
    form: 'Nobody is online right now',
    name: 'Your name',
    email: 'Your email',
    send: 'Send contact',
    saved: 'Thanks! We will get back to you.',
    consent: 'Tick the box to allow us to contact you.',
    end: 'End conversation',
    confirm: 'Yes, end it',
    start: 'Start a new conversation',
    composer: 'Your message',
  },
  pt: {
    helpful: 'Útil',
    talk: 'Falar com uma pessoa',
    form: 'Ninguém está online agora',
    name: 'Seu nome',
    email: 'Seu e-mail',
    send: 'Enviar contato',
    saved: 'Obrigado! Entraremos em contato.',
    consent: 'Marque a caixa para permitir o nosso contato.',
    end: 'Encerrar conversa',
    confirm: 'Sim, encerrar',
    start: 'Iniciar nova conversa',
    composer: 'Sua mensagem',
  },
} as const;

type Scope = Page | FrameLocator;

async function reachContactForm(scope: Scope, locale: (typeof locales)[number]): Promise<Locator> {
  const labels = LABELS[locale];
  await askInEmbed(scope, locale, UNRELATED_QUESTION);
  await scope.getByRole('button', { name: labels.talk }).click();
  const form = scope.getByRole('form', { name: labels.form });
  await expect(form).toBeVisible();
  return form;
}

test('RF-AI-10 the visitor rates an answer and the rating survives a reload', async ({
  page,
  request,
}) => {
  const widget = await createConfiguredWidget(request, ['customer.example']);
  await uploadShippingNote(request);
  await giveVisitorOwnAddress(page);
  await openHostPage(page, CUSTOMER_ORIGIN, widget.publicKey);
  const embed = page.frameLocator('#relaybird');
  await askInEmbed(embed, 'en', ANSWERABLE_QUESTION);
  const helpful = embed.getByRole('button', { name: LABELS.en.helpful, exact: true });

  await helpful.click();

  await expect(helpful).toHaveAttribute('aria-pressed', 'true');
  await openHostPage(page, CUSTOMER_ORIGIN, widget.publicKey);
  await expect(
    page.frameLocator('#relaybird').getByRole('button', { name: LABELS.en.helpful, exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
});

test('RF-WID-06 RF-WID-07 RN-27 the visitor hands off, leaves a contact and starts over', async ({
  page,
  request,
}) => {
  const labels = LABELS.en;
  const widget = await createConfiguredWidget(request, ['customer.example']);
  await giveVisitorOwnAddress(page);
  await openHostPage(page, CUSTOMER_ORIGIN, widget.publicKey);
  const embed = page.frameLocator('#relaybird');

  const form = await reachContactForm(embed, 'en');

  await expect(form.getByLabel(labels.name)).toBeFocused();
  await form.getByLabel(labels.name).fill('Maria');
  await form.getByLabel(labels.email).fill('maria@example.com');
  await form.getByRole('button', { name: labels.send }).click();
  await expect(form.getByText(labels.consent)).toBeVisible();
  await expect(form.getByRole('checkbox')).toHaveAttribute('aria-invalid', 'true');
  await form.getByRole('checkbox').check();
  await form.getByRole('button', { name: labels.send }).click();
  await expect(embed.getByText(labels.saved)).toBeVisible();

  await embed.getByRole('button', { name: labels.end }).click();
  await embed.getByRole('button', { name: labels.confirm }).click();
  const start = embed.getByRole('button', { name: labels.start });
  await expect(start).toBeFocused();
  await start.click();

  const composer = embed.getByRole('textbox', { name: labels.composer });
  await expect(composer).toBeFocused();
  await expect(embed.getByText(UNRELATED_QUESTION, { exact: true })).toHaveCount(0);
});

for (const locale of locales) {
  test.describe(`embed contact form accessibility in ${locale}`, () => {
    test.use({ locale: locale === 'pt' ? 'pt-BR' : 'en-US' });

    for (const theme of themes) {
      test(`RNF-07 the contact form has no serious axe violations in ${locale} ${theme}`, async ({
        page,
        request,
      }) => {
        await page.emulateMedia({ colorScheme: theme });
        const widget = await createConfiguredWidget(request, ['customer.example']);
        await giveVisitorOwnAddress(page);
        await page.goto(`/embed/${widget.publicKey}`);

        await reachContactForm(page, locale);

        await expectNoSeriousViolations(page);
      });
    }
  });
}
