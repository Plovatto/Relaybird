import { setRequestLocale } from 'next-intl/server';
import { Suspense } from 'react';
import { KnowledgePage } from '@/components/knowledge/knowledge-page';

export default async function KnowledgeRoute({
  params,
}: Readonly<{ params: Promise<{ locale: string }> }>) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <Suspense>
      <KnowledgePage />
    </Suspense>
  );
}
