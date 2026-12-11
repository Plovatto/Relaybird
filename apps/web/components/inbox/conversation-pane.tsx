'use client';

import { useTranslations } from 'next-intl';
import { LuArrowLeft } from 'react-icons/lu';
import { EmptyState } from '@/components/states/empty-state';
import { controlClassName } from '@/components/team/control-class-name';

type ConversationPaneProps = Readonly<{
  hasSelection: boolean;
  onBack: () => void;
}>;

export function ConversationPane({ hasSelection, onBack }: ConversationPaneProps) {
  const t = useTranslations('Inbox');

  return (
    <div className="flex flex-col gap-3">
      {hasSelection ? (
        <button
          type="button"
          onClick={onBack}
          className={`${controlClassName} inline-flex items-center gap-2 self-start px-3 font-medium md:hidden`}
        >
          <LuArrowLeft aria-hidden="true" className="size-4" />
          {t('back')}
        </button>
      ) : null}
      <EmptyState title={t('selectTitle')} description={t('selectDescription')} />
    </div>
  );
}
