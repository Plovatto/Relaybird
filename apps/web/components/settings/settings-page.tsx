import { type ReactNode, useId } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { cn } from '@/lib/cn';

type SettingsPageProps = Readonly<{
  title: string;
  description?: string;
  action?: ReactNode;
  width?: 'narrow' | 'wide';
  children: ReactNode;
}>;

export function SettingsPage({
  title,
  description,
  action,
  width = 'narrow',
  children,
}: SettingsPageProps) {
  const titleId = useId();

  return (
    <section
      aria-labelledby={titleId}
      className={cn('flex w-full flex-col gap-6', width === 'narrow' && 'max-w-2xl')}
    >
      <PageHeader titleId={titleId} title={title} description={description} actions={action} />
      {children}
    </section>
  );
}
