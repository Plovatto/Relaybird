import { setRequestLocale } from 'next-intl/server';
import { Suspense } from 'react';
import { DocumentDetailPage } from '@/components/knowledge/document-detail';

export default async function DocumentDetailRoute({
  params,
}: Readonly<{ params: Promise<{ locale: string; documentId: string }> }>) {
  const { locale, documentId } = await params;
  setRequestLocale(locale);

  return (
    <Suspense>
      <DocumentDetailPage documentId={documentId} />
    </Suspense>
  );
}
