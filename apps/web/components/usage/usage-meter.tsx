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
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium">{display}</span>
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
