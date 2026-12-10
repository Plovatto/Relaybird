import { fireEvent, screen, waitFor } from '@testing-library/dom';
import type { ComponentProps } from 'preact';
import { act } from 'preact/test-utils';
import { EmbedChat } from '../src/components/embed-chat';
import { WIDGET_DICTIONARY } from '../src/dictionary';
import { fakeApi, fakeSocket, tokenStoreWith } from './chat-doubles';
import { embedConfig, PUBLIC_KEY, visitorMessage } from './fixtures';
import { renderUi } from './render';

export const API_URL = 'https://api.relaybird.example';
export const PARENT_ORIGIN = 'https://customer.example';
const LABELS = { en: 'Your message', pt: 'Sua mensagem' } as const;

export type Setup = Readonly<{
  token?: string;
  api?: Parameters<typeof fakeApi>[0];
  socket?: Parameters<typeof fakeSocket>[0];
  locale?: 'en' | 'pt';
  chat?: Partial<ComponentProps<typeof EmbedChat>>;
}>;

let locale: 'en' | 'pt' = 'en';

export function setup(options: Setup = {}) {
  const { token, api, socket, chat } = options;
  locale = options.locale ?? 'en';
  const visitorApi = fakeApi(api);
  const fake = fakeSocket(socket);
  const { store } = tokenStoreWith(token);
  renderUi(
    <EmbedChat
      config={embedConfig()}
      publicKey={PUBLIC_KEY}
      locale={locale}
      dictionary={WIDGET_DICTIONARY[locale]}
      apiUrl={API_URL}
      chat={{ api: visitorApi, tokenStore: store, connect: fake.connect }}
      {...chat}
    />,
  );
  return { api: visitorApi, fake, store };
}

export function composer() {
  return screen.getByRole('textbox', { name: LABELS[locale] });
}

export function type(text: string) {
  void act(() => {
    fireEvent.input(composer(), { target: { value: text } });
  });
}

export function inAct(action: () => void) {
  void act(() => {
    action();
  });
}

export async function sendText(text: string) {
  type(text);
  await act(async () => {
    fireEvent.keyDown(composer(), { key: 'Enter' });
  });
}

export async function connected(fake: ReturnType<typeof fakeSocket>) {
  await waitFor(() => expect(fake.connect).toHaveBeenCalled());
}

export function aiAnswer(overrides = {}) {
  return visitorMessage({
    id: 'answer-1',
    content: 'Orders ship within **two business days** [1].',
    citations: [
      {
        ordinal: 1,
        documentTitle: 'shipping.txt',
        snippet: 'Orders ship within two business days.',
        sourceUrl: 'https://docs.example/shipping',
      },
    ],
    ...overrides,
  });
}
