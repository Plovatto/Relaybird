'use client';

import { useTranslations } from 'next-intl';
import { ConfirmDialog } from '@/components/dialog/confirm-dialog';
import { type DocumentSummary, useDeleteDocument } from '@/lib/api/documents';

type DeleteDocumentDialogProps = Readonly<{
  orgId: string;
  document: Pick<DocumentSummary, 'id' | 'title'>;
  onDeleted?: () => void;
  onClose: () => void;
}>;

export function DeleteDocumentDialog({
  orgId,
  document,
  onDeleted,
  onClose,
}: DeleteDocumentDialogProps) {
  const t = useTranslations('Knowledge.actions');
  const { mutateAsync } = useDeleteDocument(orgId);

  const confirm = async () => {
    await mutateAsync(document.id);
    onDeleted?.();
  };

  return (
    <ConfirmDialog
      title={t('deleteTitle')}
      description={t('deleteDescription', { title: document.title })}
      confirmLabel={t('deleteConfirm')}
      destructive
      onConfirm={confirm}
      onClose={onClose}
    />
  );
}
