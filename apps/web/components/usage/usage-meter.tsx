type UsageMeterProps = Readonly<{
  label: string;
  used: number;
  limit: number;
  display: string;
}>;

export function UsageMeter({ label, used, limit, display }: UsageMeterProps) {
  const ratio = limit > 0 ? Math.min(1, used / limit) : 0;

  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap items-baseline justify-between gap-x-2 text-sm">
        <span className="text-muted-foreground min-w-0">{label}</span>
        <span className="shrink-0 font-medium tabular-nums">{display}</span>
      </div>
      <progress aria-label={label} value={used} max={Math.max(limit, 1)} className="sr-only" />
      <div aria-hidden="true" className="bg-muted h-2 overflow-hidden rounded-full">
        <div
          className={ratio >= 1 ? 'h-full bg-red-600' : 'bg-primary h-full'}
          style={{ width: `${ratio * 100}%` }}
        />
      </div>
    </div>
  );
}
