import type { ReactNode } from 'react';
import { SiteHeader } from '@/components/layout/site-header';
import { MAIN_CONTENT_ID } from '@/components/layout/skip-link';

export default function AuthLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main
        id={MAIN_CONTENT_ID}
        tabIndex={-1}
        className="bg-muted/40 flex flex-1 items-start justify-center px-4 py-8 focus:outline-none sm:items-center sm:py-16"
      >
        <div className="border-border bg-card w-full max-w-md min-w-0 rounded-xl border p-5 shadow-sm sm:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
