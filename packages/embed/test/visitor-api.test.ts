import { createVisitorApi } from '../src/chat/visitor-api';
import { VisitorError } from '../src/chat/visitor-error';
import { PUBLIC_KEY, visitorMessage } from './fixtures';

const API_URL = 'https://api.relaybird.example';

function jsonResponse(body: unknown, status = 200) {
  return Promise.resolve(
    new Response(JSON.stringify(body), {
      status,
      headers: { 'content-type': 'application/json' },
    }),
  );
}

function setup(respond: () => Promise<Response>) {
  const fetchImpl = vi.fn<(input: string, init: RequestInit) => Promise<Response>>(() => respond());
  return {
    fetchImpl,
    api: createVisitorApi({ apiUrl: API_URL, publicKey: PUBLIC_KEY, fetchImpl }),
  };
}

function lastCall(fetchImpl: ReturnType<typeof setup>['fetchImpl']) {
  const [url, init] = fetchImpl.mock.calls.at(-1) ?? [];
  return { url, init, headers: new Headers(init?.headers) };
}

describe('visitor api', () => {
  it('RF-WID-04 creates a session without credentials or cookies', async () => {
    const { api, fetchImpl } = setup(() =>
      jsonResponse({
        token: 'vt_abc',
        visitor: { id: 'v1', locale: 'pt' },
        expiresAt: '2027-01-09T12:00:00.000Z',
      }),
    );

    const session = await api.createSession({
      locale: 'pt',
      pageOrigin: 'https://customer.example',
    });

    const { url, init, headers } = lastCall(fetchImpl);
    expect(session).toMatchObject({ token: 'vt_abc', visitor: { id: 'v1', locale: 'pt' } });
    expect(url).toBe(`${API_URL}/api/widget/sessions`);
    expect(init?.method).toBe('POST');
    expect(init?.credentials).toBe('omit');
    expect(headers.get('authorization')).toBeNull();
    expect(JSON.parse(String(init?.body))).toEqual({
      publicKey: PUBLIC_KEY,
      locale: 'pt',
      pageOrigin: 'https://customer.example',
    });
  });

  it('RF-WID-04 sends the token and the public key on every visitor request', async () => {
    const { api, fetchImpl } = setup(() => jsonResponse({ conversation: null }));

    await api.conversation('vt_abc');

    const { url, init, headers } = lastCall(fetchImpl);
    expect(url).toBe(`${API_URL}/api/widget/conversation`);
    expect(init?.credentials).toBe('omit');
    expect(headers.get('authorization')).toBe('Bearer vt_abc');
    expect(headers.get('x-relaybird-key')).toBe(PUBLIC_KEY);
  });

  it('RF-WID-05 posts a message with both headers and returns the stored message and answer', async () => {
    const answer = visitorMessage({ id: 'answer' });
    const { api, fetchImpl } = setup(() =>
      jsonResponse({
        message: visitorMessage({ id: 'm1', authorType: 'visitor', content: 'Hi' }),
        answer,
        status: 'ai',
      }),
    );

    const sent = await api.sendMessage('vt_abc', { content: 'Hi', clientId: 'c1' });

    const { url, init, headers } = lastCall(fetchImpl);
    expect(url).toBe(`${API_URL}/api/widget/messages`);
    expect(headers.get('authorization')).toBe('Bearer vt_abc');
    expect(headers.get('x-relaybird-key')).toBe(PUBLIC_KEY);
    expect(JSON.parse(String(init?.body))).toEqual({ content: 'Hi', clientId: 'c1' });
    expect(sent.answer).toEqual(answer);
    expect(sent.status).toBe('ai');
  });

  it('RF-WID-04 reads the open conversation and drops malformed messages', async () => {
    const { api } = setup(() =>
      jsonResponse({
        conversation: {
          id: 'c1',
          status: 'waiting',
          messages: [visitorMessage({ id: 'm1' }), { id: 'broken' }],
        },
      }),
    );

    const { conversation } = await api.conversation('vt_abc');

    expect(conversation?.status).toBe('waiting');
    expect(conversation?.messages.map((message) => message.id)).toEqual(['m1']);
  });

  it('RF-WID-05 turns an API error into its code and retry time', async () => {
    const { api } = setup(() =>
      jsonResponse(
        { code: 'RATE_LIMITED', message: 'slow down', details: { retryAfterSeconds: 42 } },
        429,
      ),
    );

    const failure = await api
      .sendMessage('vt_abc', { content: 'Hi', clientId: 'c1' })
      .catch((error: unknown) => error);

    expect(failure).toBeInstanceOf(VisitorError);
    expect(failure).toMatchObject({ code: 'RATE_LIMITED', retryAfterSeconds: 42 });
  });

  it('RF-WID-04 reports the session and widget codes unchanged', async () => {
    const invalid = setup(() =>
      jsonResponse({ code: 'VISITOR_SESSION_INVALID', details: {} }, 401),
    );
    const disabled = setup(() => jsonResponse({ code: 'WIDGET_DISABLED', details: {} }, 404));

    await expect(invalid.api.conversation('vt_abc')).rejects.toMatchObject({
      code: 'VISITOR_SESSION_INVALID',
    });
    await expect(disabled.api.createSession({ locale: 'en' })).rejects.toMatchObject({
      code: 'WIDGET_DISABLED',
    });
  });

  it('RF-WID-05 a network failure and an unreadable body become plain errors', async () => {
    const offline = setup(() => Promise.reject(new TypeError('Failed to fetch')));
    const garbled = setup(() => Promise.resolve(new Response('<html>', { status: 502 })));

    await expect(offline.api.conversation('vt_abc')).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
    });
    await expect(garbled.api.conversation('vt_abc')).rejects.toMatchObject({
      code: 'INTERNAL_ERROR',
    });
  });

  it('RF-WID-04 refuses a session answer without a token', async () => {
    const { api } = setup(() => jsonResponse({ visitor: { id: 'v1', locale: 'en' } }));

    await expect(api.createSession({ locale: 'en' })).rejects.toMatchObject({
      code: 'INTERNAL_ERROR',
    });
  });

  it('RF-AI-10 posts feedback, handoff, contact and close with both headers', async () => {
    const { api, fetchImpl } = setup(() =>
      jsonResponse({ status: 'waiting', agentsOnline: false }),
    );

    const handoff = await api.handoff('vt_abc', { reason: 'two_fallbacks' });
    expect(handoff).toEqual({ status: 'waiting', agentsOnline: false });
    expect(lastCall(fetchImpl).url).toBe(`${API_URL}/api/widget/handoff`);
    expect(JSON.parse(String(lastCall(fetchImpl).init?.body))).toEqual({ reason: 'two_fallbacks' });

    await api.feedback('vt_abc', { messageId: 'm1', value: null });
    expect(lastCall(fetchImpl).url).toBe(`${API_URL}/api/widget/feedback`);
    expect(JSON.parse(String(lastCall(fetchImpl).init?.body))).toEqual({
      messageId: 'm1',
      value: null,
    });

    await api.contact('vt_abc', { name: 'Maria', email: 'maria@example.com', consent: true });
    expect(lastCall(fetchImpl).url).toBe(`${API_URL}/api/widget/contact`);

    await api.close('vt_abc');
    const { url, headers } = lastCall(fetchImpl);
    expect(url).toBe(`${API_URL}/api/widget/close`);
    expect(headers.get('authorization')).toBe('Bearer vt_abc');
    expect(headers.get('x-relaybird-key')).toBe(PUBLIC_KEY);
  });

  it('RN-27 maps CONSENT_REQUIRED and refuses a malformed handoff answer', async () => {
    const refused = setup(() => jsonResponse({ code: 'CONSENT_REQUIRED' }, 400));
    await expect(
      refused.api.contact('vt_abc', { name: 'Maria', email: 'maria@example.com', consent: false }),
    ).rejects.toMatchObject({ code: 'CONSENT_REQUIRED' });

    const malformed = setup(() => jsonResponse({ status: 'waiting' }));
    await expect(
      malformed.api.handoff('vt_abc', { reason: 'visitor_request' }),
    ).rejects.toMatchObject({
      code: 'INTERNAL_ERROR',
    });
  });
});
