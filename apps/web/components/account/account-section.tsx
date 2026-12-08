import { type ReactNode, useId } from 'react';

type AccountSectionProps = Readonly<{
  title: string;
  children: ReactNode;
}>;

export function AccountSection({ title, children }: AccountSectionProps) {
  const titleId = useId();

  return (
    <section aria-labelledby={titleId} className="border-border flex flex-col gap-4 border-b pb-8">
      <h2 id={titleId} className="text-lg font-semibold">
        {title}
      </h2>
      {children}
    </section>
  );
}
