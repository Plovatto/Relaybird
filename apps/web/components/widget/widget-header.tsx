type WidgetHeaderProps = Readonly<{
  title: string;
  subtitle: string;
  closeLabel: string;
  onClose?: () => void;
}>;

export function WidgetHeader({ title, subtitle, closeLabel, onClose }: WidgetHeaderProps) {
  return (
    <header className="bg-widget-accent text-widget-accent-foreground flex items-center gap-3 px-4 py-3">
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-base leading-tight font-semibold">{title}</h1>
        <p className="truncate text-xs">{subtitle}</p>
      </div>
      {onClose ? (
        <button
          type="button"
          onClick={onClose}
          aria-label={closeLabel}
          className="focus-visible:ring-widget-accent-foreground -mr-2 inline-flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-black/10 focus-visible:ring-2 focus-visible:outline-none"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="size-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      ) : null}
    </header>
  );
}
