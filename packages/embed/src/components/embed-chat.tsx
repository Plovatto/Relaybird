import type { WidgetLocale } from '@relaybird/loader/config';
import { useEffect, useId, useRef } from 'preact/hooks';
import type { HandoffReason } from '../chat/types';
import type { BridgeInit, BridgeTarget } from '../bridge';
import { describeError } from '../chat/error-text';
import { useChat, type UseChatDependencies } from '../chat/use-chat';
import type { EmbedConfig } from '../config';
import type { WidgetDictionary } from '../dictionary';
import { useEmbedBridge } from '../use-embed-bridge';
import { ConversationActions } from './conversation-actions';
import { ConversationEnded } from './conversation-ended';
import { MessageList } from './message-list';
import { PoweredByBadge } from './powered-by-badge';
import { PrivacyNotice } from './privacy-notice';
import { WelcomeBubble } from './welcome-bubble';
import { WaitingNotice } from './waiting-notice';
import { WidgetComposer } from './widget-composer';
import { WidgetHeader } from './widget-header';
import { WidgetPanel } from './widget-panel';

type EmbedChatProps = Readonly<{
  config: EmbedConfig;
  publicKey: string;
  locale: WidgetLocale;
  dictionary: WidgetDictionary;
  siteUrl?: string | undefined;
  apiUrl?: string | undefined;
  parent?: BridgeTarget | null;
  chat?: UseChatDependencies;
}>;

export function EmbedChat({
  config,
  publicKey,
  locale,
  dictionary,
  siteUrl,
  apiUrl,
  parent,
  chat: chatDependencies,
}: EmbedChatProps) {
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const startRef = useRef<HTMLButtonElement>(null);
  const pendingFocusRef = useRef<'start' | 'composer' | null>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<BridgeInit | null>(null);
  const openRef = useRef(false);
  const unreadRef = useRef(0);
  const noticeId = useId();
  const { requestClose, sendUnread } = useEmbedBridge({
    config,
    publicKey,
    parent,
    onInit: (init) => {
      pageRef.current = init;
    },
    onOpen: () => {
      openRef.current = true;
      unreadRef.current = 0;
      composerRef.current?.focus();
    },
    onClose: () => {
      openRef.current = false;
    },
  });
  const chat = useChat({
    apiUrl,
    publicKey,
    locale,
    getPage: () => pageRef.current,
    onIncoming: () => {
      if (!openRef.current) {
        unreadRef.current += 1;
        sendUnread(unreadRef.current);
      }
    },
    ...chatDependencies,
  });
  const welcome = config.welcome[locale];
  const lastMessage = chat.messages.at(-1);
  const status = chat.status ?? 'ai';
  const ended = status === 'closed';
  const started =
    chat.pending.length > 0 || chat.messages.some(({ authorType }) => authorType !== 'system');
  const offerVisible = status === 'ai' && chat.messages.some(({ offerHandoff }) => offerHandoff);
  const canHandoff = config.handoffEnabled && status === 'ai' && started;

  const requestHandoff = async (reason: HandoffReason) => {
    const handoff = await chat.requestHandoff(reason);
    if (handoff?.agentsOnline) {
      composerRef.current?.focus();
    }
  };

  const endConversation = async () => {
    pendingFocusRef.current = 'start';
    if (!(await chat.closeConversation())) {
      pendingFocusRef.current = null;
      composerRef.current?.focus();
    }
  };

  const startNewConversation = () => {
    pendingFocusRef.current = 'composer';
    chat.startNewConversation();
  };

  useEffect(() => {
    if (pendingFocusRef.current === 'start' && ended) {
      startRef.current?.focus();
      pendingFocusRef.current = null;
    } else if (pendingFocusRef.current === 'composer' && !ended) {
      composerRef.current?.focus();
      pendingFocusRef.current = null;
    }
  }, [ended]);

  useEffect(() => {
    const log = logRef.current;
    if (log) {
      log.scrollTop = log.scrollHeight;
    }
  }, [chat.messages, chat.pending, chat.typing, lastMessage?.content]);

  return (
    <WidgetPanel
      logRef={logRef}
      header={
        <WidgetHeader
          title={config.assistantName}
          subtitle={config.organizationName}
          closeLabel={dictionary.closeLabel}
          onClose={requestClose}
        />
      }
      messagesLabel={dictionary.messagesLabel}
      footer={
        <>
          {chat.unavailable ? (
            <p role="alert" className="rb-error">
              {dictionary.unavailableText}
            </p>
          ) : null}
          {chat.error && !chat.unavailable ? (
            <p role="alert" className="rb-error">
              {describeError(chat.error, dictionary)}
            </p>
          ) : null}
          {status === 'waiting' ? (
            <WaitingNotice
              dictionary={dictionary}
              contactSaved={chat.contactSaved}
              agentsOnline={chat.agentsOnline}
              onContact={chat.saveContact}
            />
          ) : null}
          {ended ? (
            <ConversationEnded
              dictionary={dictionary}
              buttonRef={startRef}
              onStart={startNewConversation}
            />
          ) : (
            <>
              <ConversationActions
                dictionary={dictionary}
                canHandoff={canHandoff && !offerVisible}
                canEnd={started}
                onHandoff={() => void requestHandoff('visitor_request')}
                onEnd={() => void endConversation()}
              />
              <WidgetComposer
                label={dictionary.composerLabel}
                placeholder={dictionary.composerPlaceholder}
                sendLabel={dictionary.sendLabel}
                charactersLabel={dictionary.charactersLabel}
                limitLabel={dictionary.limitLabel}
                describedBy={noticeId}
                textareaRef={composerRef}
                disabled={chat.unavailable}
                onSubmit={chat.sendMessage}
              />
            </>
          )}
          <PrivacyNotice id={noticeId} text={dictionary.privacyNotice} />
          {config.showBadge ? (
            <PoweredByBadge label={dictionary.poweredBy} href={siteUrl} />
          ) : (
            <div className="rb-badge-space" />
          )}
        </>
      }
    >
      {welcome.trim() === '' ? null : (
        <WelcomeBubble author={config.assistantName} text={welcome} />
      )}
      <MessageList
        messages={chat.messages}
        pending={chat.pending}
        typing={chat.typing}
        assistantName={config.assistantName}
        dictionary={dictionary}
        onRate={(messageId, value) => void chat.rate(messageId, value)}
        onHandoff={canHandoff ? () => void requestHandoff('two_fallbacks') : undefined}
      />
    </WidgetPanel>
  );
}
