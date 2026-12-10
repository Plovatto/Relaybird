type PoweredByBadgeProps = Readonly<{ label: string; href?: string | undefined }>;

export function PoweredByBadge({ label, href }: PoweredByBadgeProps) {
  return (
    <p className="rb-badge">
      {href ? (
        <a href={href} target="_blank" rel="noopener noreferrer">
          {label}
        </a>
      ) : (
        label
      )}
    </p>
  );
}
