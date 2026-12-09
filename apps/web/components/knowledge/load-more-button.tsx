'use client';

import { useTranslations } from 'next-intl';
import { controlClassName } from '@/components/team/control-class-name';

type LoadMoreButtonProps = Readonly<{
  hasNextPage: boolean;
  loading: boolean;
  onClick: () => void;
}>;

export function LoadMoreButton({ hasNextPage, loading, onClick }: LoadMoreButtonProps) {
  const t = useTranslations('Knowledge');

  if (!hasNextPage) {
    return null;
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={loading}
      className={`${controlClassName} self-center px-4 font-medium`}
    >
      {loading ? t('loadingMore') : t('loadMore')}
    </button>
  );
}
