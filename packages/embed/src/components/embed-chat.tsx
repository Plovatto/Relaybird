import type { WidgetLocale } from '@relaybird/loader/config';
import { useId, useRef } from 'preact/hooks';
import type { BridgeTarget } from '../bridge';
import type { EmbedConfig } from '../config';
import type { WidgetDictionary } from '../dictionary';
import { useEmbedBridge } from '../use-embed-bridge';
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
  parent?: BridgeTarget | null;
}>;

export function EmbedChat({
  config,
  publicKey,
  locale,
  dictionary,
  siteUrl,
  parent,
}: EmbedChatProps) {
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const noticeId = useId();
  const { requestClose } = useEmbedBridge({
    config,
    publicKey,
    parent,
    onOpen: () => composerRef.current?.focus(),
  });
  const welcome = config.welcome[locale];

  return (
    <WidgetPanel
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
          <WidgetComposer
            label={dictionary.composerLabel}
            placeholder={dictionary.composerPlaceholder}
            sendLabel={dictionary.sendLabel}
            describedBy={noticeId}
            textareaRef={composerRef}
            disabled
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
    </WidgetPanel>
  );
}
