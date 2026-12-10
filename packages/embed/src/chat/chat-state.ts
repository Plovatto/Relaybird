import type { ConversationStatus, FeedbackValue, VisitorMessage } from './types';

export type PendingMessage = Readonly<{ clientId: string; content: string }>;

export type ChatState = Readonly<{
  messages: readonly VisitorMessage[];
  pending: readonly PendingMessage[];
  typing: boolean;
  status: ConversationStatus | null;
}>;

export type ChatAction =
  | Readonly<{
      type: 'restore';
      messages: readonly VisitorMessage[];
      status: ConversationStatus | null;
    }>
  | Readonly<{ type: 'pending'; clientId: string; content: string }>
  | Readonly<{ type: 'rejected'; clientId: string }>
  | Readonly<{ type: 'message'; message: VisitorMessage; clientId?: string }>
  | Readonly<{ type: 'delta'; messageId: string; text: string }>
  | Readonly<{ type: 'done'; message: VisitorMessage }>
  | Readonly<{ type: 'typing'; isTyping: boolean }>
  | Readonly<{ type: 'status'; status: ConversationStatus }>
  | Readonly<{ type: 'feedback'; messageId: string; value: FeedbackValue | null }>
  | Readonly<{ type: 'reset' }>;

export const initialChatState: ChatState = {
  messages: [],
  pending: [],
  typing: false,
  status: null,
};

function upsert(messages: readonly VisitorMessage[], message: VisitorMessage): VisitorMessage[] {
  const position = messages.findIndex((candidate) => candidate.id === message.id);
  if (position === -1) {
    return [...messages, message];
  }
  return messages.map((candidate, index) => (index === position ? message : candidate));
}

function withoutPending(
  pending: readonly PendingMessage[],
  settled: Readonly<{ clientId?: string | undefined; content?: string | undefined }>,
): PendingMessage[] {
  const position = pending.findIndex((candidate) =>
    settled.clientId === undefined
      ? candidate.content === settled.content
      : candidate.clientId === settled.clientId,
  );
  return position === -1 ? [...pending] : pending.filter((_, index) => index !== position);
}

function streamingStub(messageId: string, text: string): VisitorMessage {
  return {
    id: messageId,
    conversationId: '',
    authorType: 'ai',
    authorName: null,
    content: text,
    status: 'streaming',
    citations: [],
    offerHandoff: false,
    canRate: false,
    feedback: null,
    createdAt: '',
  };
}

function appendDelta(
  messages: readonly VisitorMessage[],
  messageId: string,
  text: string,
): VisitorMessage[] {
  const current = messages.find((candidate) => candidate.id === messageId);
  if (!current) {
    return [...messages, streamingStub(messageId, text)];
  }
  if (current.status === 'final') {
    return [...messages];
  }
  return upsert(messages, { ...current, content: current.content + text });
}

function restored(
  current: readonly VisitorMessage[],
  history: readonly VisitorMessage[],
): VisitorMessage[] {
  const known = new Set(history.map((message) => message.id));
  return [...history, ...current.filter((message) => !known.has(message.id))];
}

export function chatReducer(state: ChatState, action: ChatAction): ChatState {
  switch (action.type) {
    case 'restore':
      return {
        ...state,
        messages: restored(state.messages, action.messages),
        status: action.status ?? state.status,
      };
    case 'pending':
      return {
        ...state,
        pending: [...state.pending, { clientId: action.clientId, content: action.content }],
      };
    case 'rejected':
      return { ...state, pending: withoutPending(state.pending, { clientId: action.clientId }) };
    case 'message': {
      const settled =
        action.message.authorType === 'visitor'
          ? withoutPending(
              state.pending,
              action.clientId === undefined
                ? { content: action.message.content }
                : { clientId: action.clientId },
            )
          : state.pending;
      return { ...state, messages: upsert(state.messages, action.message), pending: settled };
    }
    case 'delta':
      return { ...state, messages: appendDelta(state.messages, action.messageId, action.text) };
    case 'done':
      return { ...state, messages: upsert(state.messages, action.message) };
    case 'typing':
      return { ...state, typing: action.isTyping };
    case 'status':
      return { ...state, status: action.status };
    case 'feedback':
      return {
        ...state,
        messages: state.messages.map((message) =>
          message.id === action.messageId ? { ...message, feedback: action.value } : message,
        ),
      };
    case 'reset':
      return initialChatState;
  }
}
