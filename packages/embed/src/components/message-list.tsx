import type { PendingMessage } from '../chat/chat-state';
import type { FeedbackValue, VisitorMessage } from '../chat/types';
import type { WidgetDictionary } from '../dictionary';
import { ChatMessage } from './chat-message';

type MessageListProps = Readonly<{
  messages: readonly VisitorMessage[];
  pending: readonly PendingMessage[];
  typing: boolean;
  assistantName: string;
  dictionary: WidgetDictionary;
  onRate?: ((messageId: string, value: FeedbackValue) => void) | undefined;
  onHandoff?: (() => void) | undefined;
}>;

function systemText(key: string, dictionary: WidgetDictionary): string | null {
  switch (key) {
    case 'handoff_requested':
      return dictionary.systemHandoffRequested;
    case 'closed_by_visitor':
      return dictionary.systemClosedByVisitor;
    default:
      return null;
  }
}

function authorOf(
  message: VisitorMessage,
  assistantName: string,
  dictionary: WidgetDictionary,
): string {
  if (message.authorType === 'visitor') {
    return dictionary.visitorAuthor;
  }
  return message.authorType === 'ai' ? assistantName : (message.authorName ?? assistantName);
}

function pendingMessage(pending: PendingMessage): VisitorMessage {
  return {
    id: `pending-${pending.clientId}`,
    conversationId: '',
    authorType: 'visitor',
    authorName: null,
    content: pending.content,
    status: 'final',
    citations: [],
    offerHandoff: false,
    canRate: false,
    feedback: null,
    createdAt: '',
  };
}

export function MessageList({
  messages,
  pending,
  typing,
  assistantName,
  dictionary,
  onRate,
  onHandoff,
}: MessageListProps) {
  return (
    <>
      {[...messages, ...pending.map(pendingMessage)].map((message) => {
        if (message.authorType === 'system') {
          const text = systemText(message.content, dictionary);
          return text === null ? null : (
            <p key={message.id} className="rb-system">
              {text}
            </p>
          );
        }
        return (
          <ChatMessage
            key={`${message.id}-${message.status}`}
            message={message}
            author={authorOf(message, assistantName, dictionary)}
            dictionary={dictionary}
            onRate={onRate}
            onHandoff={onHandoff}
          />
        );
      })}
      {typing ? (
        <div className="rb-typing">
          <span className="rb-sr-only">{dictionary.typingLabel}</span>
          <span aria-hidden="true" className="rb-dots">
            <span />
            <span />
            <span />
          </span>
        </div>
      ) : null}
    </>
  );
}
