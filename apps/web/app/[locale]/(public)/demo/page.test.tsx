import { render, screen } from '@testing-library/react';
import { createTranslator } from 'next-intl';
import en from '@/messages/en.json';
import DemoPage from './page';

const DEMO_KEY = 'pk_live_demowidgetkey0000000';

vi.mock('next-intl/server', () => ({
  setRequestLocale: vi.fn(),
  getTranslations: vi.fn(async ({ namespace }: { namespace: string }) =>
    createTranslator({ locale: 'en', messages: en, namespace } as never),
  ),
}));

vi.mock('next-intl', async (importOriginal) => {
  const original = await importOriginal<typeof import('next-intl')>();
  return {
    ...original,
    useTranslations: (namespace: string) =>
      createTranslator({ locale: 'en', messages: en, namespace } as never),
  };
});

vi.mock('@/components/demo/demo-agent-entry', () => ({
  DemoAgentEntry: () => <button type="button">Enter as demo agent</button>,
}));

vi.mock('@/components/demo/question-script', () => ({
  QuestionScript: () => <section data-testid="question-script" />,
}));

vi.mock('@/lib/security/get-nonce', () => ({
  getNonce: vi.fn(async () => 'nonce-value'),
}));

async function renderDemoPage() {
  render(await DemoPage({ params: Promise.resolve({ locale: 'en' }) }));
}

describe('DemoPage', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    document.querySelectorAll('script[data-key]').forEach((script) => script.remove());
  });

  it('renders the title, the four steps and the notices', async () => {
    vi.stubEnv('NEXT_PUBLIC_DEMO_PUBLIC_KEY', DEMO_KEY);

    await renderDemoPage();

    expect(screen.getByRole('heading', { level: 1, name: en.Demo.title })).toBeInTheDocument();
    expect(screen.getAllByRole('listitem').length).toBeGreaterThanOrEqual(7);
    expect(screen.getByText(en.Demo.notices.shared)).toBeInTheDocument();
    expect(screen.getByText(en.Demo.notices.reset)).toBeInTheDocument();
    expect(screen.getByText(en.Demo.notices.personalData)).toBeInTheDocument();
  });

  it('RF-UI-06 shows the agent entry and loads the widget with the demo key', async () => {
    vi.stubEnv('NEXT_PUBLIC_DEMO_PUBLIC_KEY', DEMO_KEY);

    await renderDemoPage();

    expect(screen.getByRole('button', { name: 'Enter as demo agent' })).toBeInTheDocument();
    const script = document.querySelector('script[data-key]');
    expect(script).toHaveAttribute('src', '/widget.js');
    expect(script).toHaveAttribute('data-key', DEMO_KEY);
    expect(script).toHaveAttribute('nonce', 'nonce-value');
  });

  it('RF-UI-06 without the demo key the entry and the widget are absent but the script renders', async () => {
    vi.stubEnv('NEXT_PUBLIC_DEMO_PUBLIC_KEY', '');

    await renderDemoPage();

    expect(screen.queryByRole('button', { name: 'Enter as demo agent' })).toBeNull();
    expect(document.querySelector('script[data-key]')).toBeNull();
    expect(screen.getByTestId('question-script')).toBeInTheDocument();
  });
});
