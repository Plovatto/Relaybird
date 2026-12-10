import type { ComponentChildren } from 'preact';

type WidgetPanelProps = Readonly<{
  header: ComponentChildren;
  messagesLabel: string;
  footer: ComponentChildren;
  children?: ComponentChildren;
}>;

export function WidgetPanel({ header, messagesLabel, footer, children }: WidgetPanelProps) {
  return (
    <div className="rb-panel">
      {header}
      <div
        role="log"
        aria-live="polite"
        aria-relevant="additions"
        aria-label={messagesLabel}
        className="rb-log"
      >
        {children}
      </div>
      {footer}
    </div>
  );
}
