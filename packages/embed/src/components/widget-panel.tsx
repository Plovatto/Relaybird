import type { ComponentChildren, Ref } from 'preact';

type WidgetPanelProps = Readonly<{
  header: ComponentChildren;
  messagesLabel: string;
  footer: ComponentChildren;
  logRef?: Ref<HTMLDivElement>;
  children?: ComponentChildren;
}>;

export function WidgetPanel({ header, messagesLabel, footer, logRef, children }: WidgetPanelProps) {
  return (
    <div className="rb-panel">
      {header}
      <div
        ref={logRef}
        role="log"
        tabIndex={0}
        aria-live="polite"
        aria-relevant="additions"
        aria-label={messagesLabel}
        className="rb-log"
      >
        {children}
      </div>
      <div className="rb-footer">{footer}</div>
    </div>
  );
}
