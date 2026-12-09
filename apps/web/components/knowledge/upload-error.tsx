'use client';

import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { ApiError } from '@/lib/api/api-error';
import { cn } from '@/lib/cn';
import { useUploadErrorMessage } from './use-upload-error-message';

function getExistingDocumentId(error: unknown): string | undefined {
  if (!(error instanceof ApiError) || error.code !== 'DOCUMENT_DUPLICATE') {
    return undefined;
  }
  const { documentId } = error.details;
  return typeof documentId === 'string' ? documentId : undefined;
}

type UploadErrorProps = Readonly<{
  error: unknown;
  className?: string;
}>;

export function UploadError({ error, className }: UploadErrorProps) {
  const t = useTranslations('Knowledge.upload');
  const getMessage = useUploadErrorMessage();
  const existingId = getExistingDocumentId(error);

  return (
    <div
      role="alert"
      className={cn(
        'flex flex-wrap items-center gap-x-2 text-xs text-red-700 dark:text-red-300',
        className,
      )}
    >
      <span>{getMessage(error)}</span>
      {existingId ? (
        <Link
          href={`/app/knowledge/${existingId}`}
          className="focus-visible:ring-ring rounded-sm font-medium underline underline-offset-2 focus-visible:ring-2 focus-visible:outline-none"
        >
          {t('viewExisting')}
        </Link>
      ) : null}
    </div>
  );
}
