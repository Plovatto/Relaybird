type UsageMeterProps = Readonly<{
  label: string;
  used: number;
  limit: number;
  display: string;
}>;

const meterClassName = 'flex flex-col gap-1';
const meterBarClassName = 'bg-muted h-2 overflow-hidden rounded-full';

export function UsageMeterSkeleton() {
  return (
    <div aria-hidden="true" className={meterClassName}>
      <div className="flex h-5 items-center">
        <div className="bg-muted h-3 w-1/3 rounded-md motion-safe:animate-pulse" />
      </div>
      <div className={meterBarClassName} />
    </div>
  );
}

export function UsageMeter({ label, used, limit, display }: UsageMeterProps) {
  const ratio = limit > 0 ? Math.min(1, used / limit) : 0;

  return (
    <div className={meterClassName}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-2 text-sm">
        <span className="text-muted-foreground min-w-0">{label}</span>
        <span className="shrink-0 font-medium tabular-nums">{display}</span>
      </div>
      <progress aria-label={label} value={used} max={Math.max(limit, 1)} className="sr-only" />
      <div aria-hidden="true" className={meterBarClassName}>
        <div
          className={ratio >= 1 ? 'h-full bg-red-600' : 'bg-primary h-full'}
          style={{ width: `${ratio * 100}%` }}
        />
      </div>
    </div>
  );
}
