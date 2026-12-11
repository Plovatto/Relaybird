import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { LuInfo } from 'react-icons/lu';
import { DemoAgentEntry } from '@/components/demo/demo-agent-entry';
import { DemoSteps } from '@/components/demo/demo-steps';
import { DemoWidget } from '@/components/demo/demo-widget';
import { QuestionScript } from '@/components/demo/question-script';
import { PageHeader } from '@/components/layout/page-header';

type DemoPageProps = Readonly<{ params: Promise<{ locale: string }> }>;

const NOTICE_KEYS = ['shared', 'reset', 'personalData'] as const;

export async function generateMetadata({ params }: DemoPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Demo' });
  return { title: t('title') };
}

export default async function DemoPage({ params }: DemoPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'Demo' });
  const enabled = Boolean(process.env.NEXT_PUBLIC_DEMO_PUBLIC_KEY);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-8 sm:px-6">
      <PageHeader title={t('title')} description={t('description')} />
      <DemoSteps />
      <QuestionScript />
      {enabled ? (
        <section aria-labelledby="demo-agent-title" className="flex flex-col gap-3">
          <h2 id="demo-agent-title" className="text-lg font-semibold tracking-tight">
            {t('agentTitle')}
          </h2>
          <p className="text-muted-foreground text-sm">{t('agentDescription')}</p>
          <DemoAgentEntry />
        </section>
      ) : null}
      <section
        aria-labelledby="demo-notices-title"
        className="border-border bg-muted flex flex-col gap-2 rounded-md border p-3 text-sm"
      >
        <h2 id="demo-notices-title" className="flex items-center gap-2 font-medium">
          <LuInfo aria-hidden="true" className="size-4 shrink-0" />
          {t('noticesTitle')}
        </h2>
        <ul className="flex list-disc flex-col gap-1 pl-6">
          {NOTICE_KEYS.map((key) => (
            <li key={key}>{t(`notices.${key}`)}</li>
          ))}
        </ul>
      </section>
      {await DemoWidget()}
    </div>
  );
}
