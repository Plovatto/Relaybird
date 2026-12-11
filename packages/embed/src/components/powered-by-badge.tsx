type PoweredByBadgeProps = Readonly<{
  label: string;
  href?: string | undefined;
  newTabLabel?: string | undefined;
}>;

export function PoweredByBadge({ label, href, newTabLabel }: PoweredByBadgeProps) {
  return (
    <p className="rb-badge">
      {href ? (
        <a href={href} target="_blank" rel="noopener noreferrer">
          {label}
          {newTabLabel ? <span className="rb-sr-only"> {newTabLabel}</span> : null}
        </a>
      ) : (
        label
      )}
    </p>
  );
}
