import type { ReactNode } from 'react';

type WidgetPanelProps = Readonly<{
  header: ReactNode;
  messagesLabel: string;
  footer: ReactNode;
  children: ReactNode;
}>;

export function WidgetPanel({ header, messagesLabel, footer, children }: WidgetPanelProps) {
  return (
    <div className="bg-card text-foreground flex h-full w-full flex-col">
      {header}
      <div
        role="log"
        aria-live="polite"
        aria-relevant="additions"
        aria-label={messagesLabel}
        className="flex flex-1 flex-col gap-3 overflow-y-auto p-4"
      >
        {children}
      </div>
      {footer}
    </div>
  );
}
