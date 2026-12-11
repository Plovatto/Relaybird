import { setRequestLocale } from 'next-intl/server';
import { Suspense } from 'react';
import { InboxPage } from '@/components/inbox/inbox-page';

export default async function InboxRoute({
  params,
}: Readonly<{ params: Promise<{ locale: string }> }>) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <Suspense>
      <InboxPage />
    </Suspense>
  );
}
