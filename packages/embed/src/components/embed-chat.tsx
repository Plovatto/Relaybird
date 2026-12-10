import type { WidgetLocale } from '@relaybird/loader/config';
import { useEffect, useId, useRef } from 'preact/hooks';
import type { BridgeInit, BridgeTarget } from '../bridge';
import { describeError } from '../chat/error-text';
import { useChat, type UseChatDependencies } from '../chat/use-chat';
import type { EmbedConfig } from '../config';
import type { WidgetDictionary } from '../dictionary';
import { useEmbedBridge } from '../use-embed-bridge';
import { MessageList } from './message-list';
import { PoweredByBadge } from './powered-by-badge';
import { PrivacyNotice } from './privacy-notice';
import { WelcomeBubble } from './welcome-bubble';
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
          <WidgetComposer
            label={dictionary.composerLabel}
            placeholder={dictionary.composerPlaceholder}
            sendLabel={dictionary.sendLabel}
            charactersLabel={dictionary.charactersLabel}
            describedBy={noticeId}
            textareaRef={composerRef}
            disabled={chat.unavailable}
            onSubmit={chat.sendMessage}
          />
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
      />
    </WidgetPanel>
  );
}
