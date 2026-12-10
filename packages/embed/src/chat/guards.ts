import type { Citation, ConversationStatus, VisitorMessage } from './types';

const AUTHOR_TYPES: readonly unknown[] = ['visitor', 'ai', 'agent', 'system'];
const MESSAGE_STATUSES: readonly unknown[] = ['streaming', 'final'];
const FEEDBACK_VALUES: readonly unknown[] = ['helpful', 'not_helpful'];
const CONVERSATION_STATUSES: readonly unknown[] = ['ai', 'waiting', 'assigned', 'closed'];

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isCitation(value: unknown): value is Citation {
  return (
    isRecord(value) &&
    typeof value.ordinal === 'number' &&
    Number.isInteger(value.ordinal) &&
    typeof value.documentTitle === 'string' &&
    typeof value.snippet === 'string' &&
    (value.sourceUrl === null || typeof value.sourceUrl === 'string')
  );
}

export function isVisitorMessage(value: unknown): value is VisitorMessage {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.conversationId === 'string' &&
    typeof value.content === 'string' &&
    typeof value.createdAt === 'string' &&
    typeof value.offerHandoff === 'boolean' &&
    typeof value.canRate === 'boolean' &&
    (value.feedback === null || FEEDBACK_VALUES.includes(value.feedback)) &&
    (value.authorName === null || typeof value.authorName === 'string') &&
    AUTHOR_TYPES.includes(value.authorType) &&
    MESSAGE_STATUSES.includes(value.status) &&
    Array.isArray(value.citations) &&
    value.citations.every(isCitation)
  );
}

export function isConversationStatus(value: unknown): value is ConversationStatus {
  return CONVERSATION_STATUSES.includes(value);
}

export function isDeltaPayload(value: unknown): value is { messageId: string; text: string } {
  return isRecord(value) && typeof value.messageId === 'string' && typeof value.text === 'string';
}

export function isTypingPayload(value: unknown): value is { isTyping: boolean } {
  return isRecord(value) && typeof value.isTyping === 'boolean';
}

export function isStatusPayload(value: unknown): value is { status: ConversationStatus } {
  return isRecord(value) && isConversationStatus(value.status);
}
