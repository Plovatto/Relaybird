'use client';

import { useTranslations } from 'next-intl';
import { Dialog } from '@/components/dialog/dialog';
import { secondaryButtonClassName } from '@/components/forms/button-styles';
import { type DocumentSummary, useReplaceDocumentFile } from '@/lib/api/documents';
import { cn } from '@/lib/cn';
import { UploadDropzone } from './upload-dropzone';
import { UploadError } from './upload-error';

type ReplaceDocumentDialogProps = Readonly<{
  orgId: string;
  document: Pick<DocumentSummary, 'id' | 'title'>;
  onClose: () => void;
}>;

export function ReplaceDocumentDialog({ orgId, document, onClose }: ReplaceDocumentDialogProps) {
  const t = useTranslations('Knowledge.actions');
  const tCommon = useTranslations('ConfirmDialog');
  const { mutate, isPending, error, variables } = useReplaceDocumentFile(orgId, document.id);

  const replace = ([file]: File[]) => {
    if (file) {
      mutate(file, { onSuccess: onClose });
    }
  };

  return (
    <Dialog title={t('replaceTitle')} onClose={isPending ? () => undefined : onClose}>
      <div className="flex flex-col gap-4">
        <p className="text-muted-foreground text-sm">
          {t('replaceDescription', { title: document.title })}
        </p>
        <UploadDropzone single disabled={isPending} onFiles={replace} />
        {isPending && variables ? (
          <p role="status" className="text-sm">
            {t('replaceUploading', { name: variables.name })}
          </p>
        ) : null}
        {error ? <UploadError error={error} /> : null}
        <div className="flex justify-end">
          <button
            type="button"
            data-autofocus
            disabled={isPending}
            onClick={onClose}
            className={cn(secondaryButtonClassName, 'disabled:opacity-60')}
          >
            {tCommon('cancel')}
          </button>
        </div>
      </div>
    </Dialog>
  );
}
