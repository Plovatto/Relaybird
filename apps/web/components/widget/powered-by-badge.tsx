type PoweredByBadgeProps = Readonly<{ label: string; href?: string | undefined }>;

export function PoweredByBadge({ label, href }: PoweredByBadgeProps) {
  return (
    <p className="text-muted-foreground px-4 py-2 text-center text-xs">
      {href ? (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="focus-visible:ring-ring rounded underline focus-visible:ring-2 focus-visible:outline-none"
        >
          {label}
        </a>
      ) : (
        label
      )}
    </p>
  );
}
