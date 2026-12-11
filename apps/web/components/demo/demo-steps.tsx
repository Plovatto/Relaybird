import { useTranslations } from 'next-intl';

const STEP_KEYS = ['open', 'ask', 'human', 'claim'] as const;

export function DemoSteps() {
  const t = useTranslations('Demo');

  return (
    <section aria-labelledby="demo-steps-title" className="flex flex-col gap-4">
      <h2 id="demo-steps-title" className="text-lg font-semibold tracking-tight">
        {t('stepsTitle')}
      </h2>
      <ol className="flex flex-col gap-3">
        {STEP_KEYS.map((key, index) => (
          <li
            key={key}
            className="border-border bg-card flex items-start gap-3 rounded-lg border p-4"
          >
            <span
              aria-hidden="true"
              className="bg-primary text-primary-foreground flex size-7 shrink-0 items-center justify-center rounded-full text-sm font-semibold"
            >
              {index + 1}
            </span>
            <div className="flex min-w-0 flex-col gap-1">
              <h3 className="text-sm font-medium">{t(`steps.${key}.title`)}</h3>
              <p className="text-muted-foreground text-sm">{t(`steps.${key}.body`)}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
