import { isConversationStatus, isRecord, isVisitorMessage } from './guards';
import type {
  ConversationResponse,
  SendMessageBody,
  SendMessageResponse,
  SessionBody,
  SessionResponse,
} from './types';
import { NETWORK_ERROR, VisitorError } from './visitor-error';

export const KEY_HEADER = 'X-Relaybird-Key';

type FetchLike = (input: string, init: RequestInit) => Promise<Response>;

type VisitorApiOptions = Readonly<{
  apiUrl: string;
  publicKey: string;
  fetchImpl?: FetchLike;
}>;

function errorFrom(body: unknown): VisitorError {
  if (!isRecord(body) || typeof body.code !== 'string') {
    return new VisitorError('INTERNAL_ERROR');
  }
  const details = isRecord(body.details) ? body.details : {};
  const retry = details.retryAfterSeconds;
  return new VisitorError(body.code, typeof retry === 'number' ? retry : undefined);
}

function parseSession(body: unknown): SessionResponse {
  if (!isRecord(body) || typeof body.token !== 'string' || typeof body.expiresAt !== 'string') {
    throw new VisitorError('INTERNAL_ERROR');
  }
  const { visitor } = body;
  if (!isRecord(visitor) || typeof visitor.id !== 'string') {
    throw new VisitorError('INTERNAL_ERROR');
  }
  return {
    token: body.token,
    expiresAt: body.expiresAt,
    visitor: { id: visitor.id, locale: visitor.locale === 'pt' ? 'pt' : 'en' },
  };
}

function parseConversation(body: unknown): ConversationResponse {
  if (!isRecord(body)) {
    throw new VisitorError('INTERNAL_ERROR');
  }
  const { conversation } = body;
  if (conversation === null) {
    return { conversation: null };
  }
  if (
    !isRecord(conversation) ||
    typeof conversation.id !== 'string' ||
    !isConversationStatus(conversation.status) ||
    !Array.isArray(conversation.messages)
  ) {
    throw new VisitorError('INTERNAL_ERROR');
  }
  return {
    conversation: {
      id: conversation.id,
      status: conversation.status,
      messages: conversation.messages.filter(isVisitorMessage),
    },
  };
}

function parseSent(body: unknown): SendMessageResponse {
  if (
    !isRecord(body) ||
    !isVisitorMessage(body.message) ||
    !isConversationStatus(body.status) ||
    !(body.answer === null || isVisitorMessage(body.answer))
  ) {
    throw new VisitorError('INTERNAL_ERROR');
  }
  return { message: body.message, answer: body.answer, status: body.status };
}

export function createVisitorApi({
  apiUrl,
  publicKey,
  fetchImpl = (input, init) => fetch(input, init),
}: VisitorApiOptions) {
  const call = async (path: string, init: RequestInit): Promise<unknown> => {
    let response: Response;
    try {
      response = await fetchImpl(`${apiUrl}${path}`, {
        ...init,
        credentials: 'omit',
        cache: 'no-store',
      });
    } catch {
      throw new VisitorError(NETWORK_ERROR);
    }
    const body: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      throw errorFrom(body);
    }
    return body;
  };

  const visitorHeaders = (token: string): Record<string, string> => ({
    Authorization: `Bearer ${token}`,
    [KEY_HEADER]: publicKey,
  });

  return {
    async createSession(body: Omit<SessionBody, 'publicKey'>): Promise<SessionResponse> {
      const response = await call('/api/widget/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ publicKey, ...body }),
      });
      return parseSession(response);
    },

    async conversation(token: string): Promise<ConversationResponse> {
      const response = await call('/api/widget/conversation', {
        method: 'GET',
        headers: visitorHeaders(token),
      });
      return parseConversation(response);
    },

    async sendMessage(token: string, body: SendMessageBody): Promise<SendMessageResponse> {
      const response = await call('/api/widget/messages', {
        method: 'POST',
        headers: { ...visitorHeaders(token), 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      return parseSent(response);
    },
  };
}

export type VisitorApi = ReturnType<typeof createVisitorApi>;
