'use client';

import { useTranslations } from 'next-intl';
import { controlClassName } from '@/components/team/control-class-name';

type LoadMoreButtonProps = Readonly<{
  pagination: Readonly<{
    hasNextPage: boolean;
    isFetchingNextPage: boolean;
    fetchNextPage: () => Promise<unknown>;
  }>;
}>;

export function LoadMoreButton({ pagination }: LoadMoreButtonProps) {
  const t = useTranslations('Knowledge');

  if (!pagination.hasNextPage) {
    return null;
  }

  return (
    <button
      type="button"
      onClick={() => void pagination.fetchNextPage()}
      disabled={pagination.isFetchingNextPage}
      className={`${controlClassName} self-center px-4 font-medium`}
    >
      {pagination.isFetchingNextPage ? t('loadingMore') : t('loadMore')}
    </button>
  );
}
