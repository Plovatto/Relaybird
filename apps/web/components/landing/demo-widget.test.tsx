import { render } from '@testing-library/react';
import { DemoWidget } from './demo-widget';

const security = vi.hoisted(() => ({ nonce: 'nonce-value' as string | undefined }));

vi.mock('@/lib/security/get-nonce', () => ({
  getNonce: vi.fn(async () => security.nonce),
}));

const DEMO_KEY = 'pk_live_demowidgetkey0000000';

function renderedScript(element: Awaited<ReturnType<typeof DemoWidget>>) {
  render(<>{element}</>);
  return document.querySelector('script[data-key]');
}

describe('DemoWidget', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('renders no script when the demo key is not configured', async () => {
    vi.stubEnv('NEXT_PUBLIC_DEMO_PUBLIC_KEY', '');

    expect(await DemoWidget()).toBeNull();
  });

  it('SEG-06 loads the widget script with the demo key and the request nonce', async () => {
    vi.stubEnv('NEXT_PUBLIC_DEMO_PUBLIC_KEY', DEMO_KEY);

    const script = renderedScript(await DemoWidget());

    expect(script).toHaveAttribute('src', '/widget.js');
    expect(script).toHaveAttribute('data-key', DEMO_KEY);
    expect(script).toHaveAttribute('nonce', 'nonce-value');
  });
});
