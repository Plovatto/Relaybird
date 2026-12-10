import { getNonce } from '@/lib/security/get-nonce';

export const DEMO_WIDGET_SCRIPT_SRC = '/widget.js';

export async function DemoWidget() {
  const publicKey = process.env.NEXT_PUBLIC_DEMO_PUBLIC_KEY;

  if (!publicKey) {
    return null;
  }

  return (
    <script async src={DEMO_WIDGET_SCRIPT_SRC} data-key={publicKey} nonce={await getNonce()} />
  );
}
