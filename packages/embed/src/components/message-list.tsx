import type { PendingMessage } from '../chat/chat-state';
import type { VisitorMessage } from '../chat/types';
import type { WidgetDictionary } from '../dictionary';
import { ChatMessage } from './chat-message';

type MessageListProps = Readonly<{
  messages: readonly VisitorMessage[];
  pending: readonly PendingMessage[];
  typing: boolean;
  assistantName: string;
  dictionary: WidgetDictionary;
}>;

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
    createdAt: '',
  };
}

export function MessageList({
  messages,
  pending,
  typing,
  assistantName,
  dictionary,
}: MessageListProps) {
  const visible = messages.filter((message) => message.authorType !== 'system');

  return (
    <>
      {[...visible, ...pending.map(pendingMessage)].map((message) => (
        <ChatMessage
          key={`${message.id}-${message.status}`}
          message={message}
          author={authorOf(message, assistantName, dictionary)}
          dictionary={dictionary}
        />
      ))}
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
