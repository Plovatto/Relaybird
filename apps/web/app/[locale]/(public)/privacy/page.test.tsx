import { render, screen, within } from '@testing-library/react';
import { createTranslator, NextIntlClientProvider } from 'next-intl';
import en from '@/messages/en.json';
import pt from '@/messages/pt.json';
import PrivacyPage, { generateMetadata } from './page';

vi.mock('next-intl/server', () => ({
  setRequestLocale: vi.fn(),
  getTranslations: vi.fn(
    async ({ locale, namespace }: { locale: string; namespace: string }) =>
      createTranslator({
        locale,
        messages: locale === 'pt' ? pt : en,
        namespace,
      } as never),
  ),
}));

async function renderPrivacy(locale: 'en' | 'pt' = 'en') {
  const page = await PrivacyPage({ params: Promise.resolve({ locale }) });
  render(
    <NextIntlClientProvider locale={locale} messages={locale === 'pt' ? pt : en}>
      {page}
    </NextIntlClientProvider>,
  );
}

function section(name: string) {
  const heading = screen.getByRole('heading', { level: 2, name });
  const container = heading.closest('section');
  if (!container) {
    throw new Error(`no section for ${name}`);
  }
  return within(container);
}

describe('PrivacyPage', () => {
  it('PRIV-01 states the controller and processor roles', async () => {
    await renderPrivacy();

    const roles = section('Who we are and our roles');

    expect(roles.getByText(/Relaybird is the controller/)).toBeInTheDocument();
    expect(roles.getByText(/the processor acting on its behalf/)).toBeInTheDocument();
  });

  it('PRIV-02 names Gemini and Groq and free-tier training', async () => {
    await renderPrivacy();

    const ai = section('AI providers');

    expect(ai.getByText(/Google Gemini, with Groq as a fallback/)).toBeInTheDocument();
    expect(ai.getByText(/free tiers.*model training/)).toBeInTheDocument();
  });

  it('PRIV-03 states no tracking cookies and no stored visitor IP', async () => {
    await renderPrivacy();

    const cookies = section('Cookies and local storage');

    expect(cookies.getByText(/no tracking, analytics or advertising cookies/)).toBeInTheDocument();
    expect(cookies.getByText(/never stored/)).toBeInTheDocument();
  });

  it('PRIV-04 explains export, account deletion and conversation deletion', async () => {
    await renderPrivacy();

    const rights = section('Your rights');

    expect(rights.getByText(/Export my data/)).toBeInTheDocument();
    expect(rights.getByText(/delete the account/)).toBeInTheDocument();
    expect(rights.getByText(/permanently delete a closed conversation/)).toBeInTheDocument();
  });

  it('PRIV-05 the retention section lists every row of the SPEC table', async () => {
    await renderPrivacy();

    const retention = section('How long we keep data');
    const rows = [
      /^Conversations, with their messages/,
      /^Visitors without a conversation: 30 days/,
      /^Sessions: 7 days/,
      /^Failed sign-in attempts.*24 hours/,
      /^Webhook deliveries.*30 days/,
      /^Audit events: 1 year/,
      /^Finished background jobs: 7 days/,
      /^Conversation export rows: 7 days/,
      /^Cached answers/,
      /^Processed Stripe event ids: 90 days/,
      /^Daily platform counters: 90 days/,
      /^Deleted organizations.*24 hours/,
      /^Orphaned stored files/,
    ];

    for (const row of rows) {
      expect(retention.getByText(row)).toBeInTheDocument();
    }
  });

  it('PRIV-06 discloses encryption at rest and the backup limits', async () => {
    await renderPrivacy();

    const security = section('Security and storage');

    expect(security.getByText(/encrypted at rest at Neon/)).toBeInTheDocument();
    expect(security.getByText(/short restore window/)).toBeInTheDocument();
  });

  it('has one h1 and h2 headings for every section', async () => {
    await renderPrivacy();

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(en.Legal.privacy.sections.length);
  });

  it('renders the content as text without HTML from the messages', async () => {
    const original = en.Legal.privacy.intro;
    en.Legal.privacy.intro = '<img src=x onerror=alert(1)>';

    await renderPrivacy();
    const injected = document.querySelector('img');
    en.Legal.privacy.intro = original;

    expect(injected).toBeNull();
    expect(screen.getByText('<img src=x onerror=alert(1)>')).toBeInTheDocument();
  });

  it('renders the Portuguese version and its metadata title', async () => {
    await renderPrivacy('pt');

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Política de privacidade');
    await expect(generateMetadata({ params: Promise.resolve({ locale: 'pt' }) })).resolves.toEqual({
      title: 'Política de privacidade',
    });
  });

  it('has the same sections, paragraphs and items in pt and en', () => {
    const shape = (document: typeof en.Legal.privacy) =>
      document.sections.map((entry) => [
        entry.id,
        entry.paragraphs.length,
        'items' in entry ? entry.items.length : 0,
      ]);

    expect(shape(pt.Legal.privacy)).toEqual(shape(en.Legal.privacy));
  });
});
