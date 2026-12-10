import type { Ref } from 'preact';
import type { WidgetDictionary } from '../dictionary';

type ConversationEndedProps = Readonly<{
  dictionary: WidgetDictionary;
  buttonRef: Ref<HTMLButtonElement>;
  onStart: () => void;
}>;

export function ConversationEnded({ dictionary, buttonRef, onStart }: ConversationEndedProps) {
  return (
    <div className="rb-ended">
      <p role="status">{dictionary.conversationEnded}</p>
      <button ref={buttonRef} type="button" className="rb-send" onClick={onStart}>
        {dictionary.startNewConversation}
      </button>
    </div>
  );
}
