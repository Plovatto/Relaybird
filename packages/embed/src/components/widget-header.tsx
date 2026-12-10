type WidgetHeaderProps = Readonly<{
  title: string;
  subtitle: string;
  closeLabel: string;
  onClose?: () => void;
}>;

export function WidgetHeader({ title, subtitle, closeLabel, onClose }: WidgetHeaderProps) {
  return (
    <header className="rb-header">
      <div className="rb-header-text">
        <h1 className="rb-title">{title}</h1>
        <p className="rb-subtitle">{subtitle}</p>
      </div>
      {onClose ? (
        <button type="button" onClick={onClose} aria-label={closeLabel} className="rb-close">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
          >
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      ) : null}
    </header>
  );
}
