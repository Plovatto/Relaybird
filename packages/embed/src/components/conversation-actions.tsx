import { useEffect, useRef, useState } from 'preact/hooks';
import type { WidgetDictionary } from '../dictionary';

type ConversationActionsProps = Readonly<{
  dictionary: WidgetDictionary;
  canHandoff: boolean;
  canEnd: boolean;
  onHandoff: () => void;
  onEnd: () => void;
}>;

export function ConversationActions({
  dictionary,
  canHandoff,
  canEnd,
  onHandoff,
  onEnd,
}: ConversationActionsProps) {
  const [confirming, setConfirming] = useState(false);
  const endRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);

  const returnFocusRef = useRef(false);

  useEffect(() => {
    if (confirming) {
      confirmRef.current?.focus();
    } else if (returnFocusRef.current) {
      returnFocusRef.current = false;
      endRef.current?.focus();
    }
  }, [confirming]);

  const keep = () => {
    returnFocusRef.current = true;
    setConfirming(false);
  };

  if (!canHandoff && !canEnd) {
    return null;
  }

  if (confirming) {
    return (
      <div
        role="group"
        aria-label={dictionary.endConfirmTitle}
        className="rb-actions"
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.stopPropagation();
            keep();
          }
        }}
      >
        <p className="rb-actions-title">{dictionary.endConfirmTitle}</p>
        <button
          ref={confirmRef}
          type="button"
          className="rb-pill rb-pill-danger"
          onClick={() => {
            setConfirming(false);
            onEnd();
          }}
        >
          {dictionary.endConfirmAction}
        </button>
        <button type="button" className="rb-pill" onClick={keep}>
          {dictionary.keepChatting}
        </button>
      </div>
    );
  }

  return (
    <div className="rb-actions">
      {canHandoff ? (
        <button type="button" className="rb-pill" onClick={onHandoff}>
          {dictionary.talkToPerson}
        </button>
      ) : null}
      {canEnd ? (
        <button ref={endRef} type="button" className="rb-pill" onClick={() => setConfirming(true)}>
          {dictionary.endConversation}
        </button>
      ) : null}
    </div>
  );
}
