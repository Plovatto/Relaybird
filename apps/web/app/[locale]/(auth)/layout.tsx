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
        className="flex flex-1 items-center justify-center px-4 py-10 focus:outline-none"
      >
        <div className="border-border bg-card w-full max-w-md rounded-xl border p-6 shadow-sm sm:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
