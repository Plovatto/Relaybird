import { useEffect, useId, useRef, useState } from 'preact/hooks';
import type { Citation, FeedbackValue, VisitorMessage } from '../chat/types';
import type { WidgetDictionary } from '../dictionary';
import { toSafeHref } from '../markdown/parse';
import { HandoffOffer } from './handoff-offer';
import { MarkdownView } from './markdown-view';
import { MessageRating } from './message-rating';

type ChatMessageProps = Readonly<{
  message: VisitorMessage;
  author: string;
  dictionary: WidgetDictionary;
  onRate?: ((messageId: string, value: FeedbackValue) => void) | undefined;
  onHandoff?: (() => void) | undefined;
}>;

function SourceCard({
  id,
  citation,
  dictionary,
}: Readonly<{ id: string; citation: Citation; dictionary: WidgetDictionary }>) {
  const href = citation.sourceUrl === null ? undefined : toSafeHref(citation.sourceUrl);

  return (
    <div id={id} role="dialog" aria-label={citation.documentTitle} className="rb-source">
      <p className="rb-source-title">{citation.documentTitle}</p>
      <p className="rb-source-snippet">{citation.snippet}</p>
      {href ? (
        <a href={href} target="_blank" rel="noopener noreferrer nofollow">
          {dictionary.openSource}
          <span className="rb-sr-only"> {dictionary.newTab}</span>
        </a>
      ) : null}
    </div>
  );
}

export function ChatMessage({ message, author, dictionary, onRate, onHandoff }: ChatMessageProps) {
  const [openOrdinal, setOpenOrdinal] = useState<number | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const chips = useRef(new Map<number, HTMLButtonElement>());
  const sourceId = useId();
  const mine = message.authorType === 'visitor';
  const streaming = message.status === 'streaming';
  const rendersMarkdown = message.authorType === 'ai' && !streaming;
  const open = message.citations.find((citation) => citation.ordinal === openOrdinal);

  useEffect(() => {
    if (openOrdinal === null) {
      return undefined;
    }
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) {
        setOpenOrdinal(null);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [openOrdinal]);

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || openOrdinal === null) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    chips.current.get(openOrdinal)?.focus();
    setOpenOrdinal(null);
  };

  const renderCitation = (ordinal: number) => {
    const citation = message.citations.find((candidate) => candidate.ordinal === ordinal);
    if (!citation) {
      return `[${ordinal}]`;
    }
    const expanded = openOrdinal === ordinal;
    return (
      <button
        type="button"
        className="rb-chip"
        aria-haspopup="dialog"
        aria-expanded={expanded}
        aria-controls={expanded ? sourceId : undefined}
        ref={(element) => {
          if (element) {
            chips.current.set(ordinal, element);
          } else {
            chips.current.delete(ordinal);
          }
        }}
        onClick={() => setOpenOrdinal(expanded ? null : ordinal)}
      >
        [{ordinal}]
        <span className="rb-sr-only">
          {' '}
          {dictionary.sourceLabel.replace('{title}', citation.documentTitle)}
        </span>
      </button>
    );
  };

  return (
    <div
      ref={rootRef}
      className={mine ? 'rb-message rb-message-mine' : 'rb-message'}
      onKeyDown={onKeyDown}
    >
      <span className="rb-author">{author}</span>
      {rendersMarkdown ? (
        <div className="rb-bubble rb-markdown">
          <MarkdownView text={message.content} renderCitation={renderCitation} />
        </div>
      ) : (
        <p className="rb-bubble" aria-hidden={streaming ? 'true' : undefined}>
          {message.content}
        </p>
      )}
      {open ? <SourceCard id={sourceId} citation={open} dictionary={dictionary} /> : null}
      {onRate && message.canRate && message.authorType === 'ai' && !streaming ? (
        <MessageRating
          value={message.feedback}
          dictionary={dictionary}
          onRate={(value) => onRate(message.id, value)}
        />
      ) : null}
      {onHandoff && message.offerHandoff ? (
        <HandoffOffer dictionary={dictionary} onAccept={onHandoff} />
      ) : null}
    </div>
  );
}
