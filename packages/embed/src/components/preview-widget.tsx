import { LOADER_TEXT } from '@relaybird/loader/text';
import { LAUNCHER_ICON_PATH, readableOn } from '@relaybird/loader/ui';
import { useId } from 'preact/hooks';
import { WIDGET_DICTIONARY } from '../dictionary';
import type { PreviewProps } from '../preview-types';
import { PoweredByBadge } from './powered-by-badge';
import { PrivacyNotice } from './privacy-notice';
import { WelcomeBubble } from './welcome-bubble';
import { WidgetComposer } from './widget-composer';
import { WidgetHeader } from './widget-header';
import { WidgetPanel } from './widget-panel';

const ignoreClose = () => undefined;

export function PreviewWidget({
  color,
  accentForeground,
  position,
  launcherLabel,
  assistantName,
  organizationName,
  welcome,
  showBadge,
  locale,
}: PreviewProps) {
  const noticeId = useId();
  const dictionary = WIDGET_DICTIONARY[locale];
  const label = launcherLabel?.trim() || LOADER_TEXT[locale].launcherLabel;
  const welcomeText = welcome[locale];

  return (
    <div className="pv">
      <div
        className="r"
        data-side={position}
        style={{
          '--c': color,
          '--t': readableOn(color),
          '--widget-accent': color,
          '--widget-accent-foreground': accentForeground,
        }}
      >
        <button type="button" className="l" tabIndex={-1}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d={LAUNCHER_ICON_PATH} />
          </svg>
          <span>{label}</span>
        </button>
        <div className="p">
          <WidgetPanel
            header={
              <WidgetHeader
                title={assistantName}
                subtitle={organizationName}
                closeLabel={dictionary.closeLabel}
                onClose={ignoreClose}
              />
            }
            messagesLabel={dictionary.messagesLabel}
            footer={
              <>
                <WidgetComposer
                  label={dictionary.composerLabel}
                  placeholder={dictionary.composerPlaceholder}
                  sendLabel={dictionary.sendLabel}
                  charactersLabel={dictionary.charactersLabel}
                  limitLabel={dictionary.limitLabel}
                  describedBy={noticeId}
                  disabled
                />
                <PrivacyNotice id={noticeId} text={dictionary.privacyNotice} />
                {showBadge ? (
                  <PoweredByBadge label={dictionary.poweredBy} />
                ) : (
                  <div className="rb-badge-space" />
                )}
              </>
            }
          >
            {welcomeText.trim() === '' ? null : (
              <WelcomeBubble author={assistantName} text={welcomeText} />
            )}
          </WidgetPanel>
        </div>
      </div>
    </div>
  );
}
