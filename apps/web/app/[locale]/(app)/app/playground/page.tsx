import { setRequestLocale } from 'next-intl/server';
import { PlaygroundPage } from '@/components/playground/playground-page';

export default async function PlaygroundRoute({
  params,
}: Readonly<{ params: Promise<{ locale: string }> }>) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <PlaygroundPage />;
}
