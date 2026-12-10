'use client';

import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { ConfirmDialog } from '@/components/dialog/confirm-dialog';
import { secondaryButtonClassName } from '@/components/forms/button-styles';
import { type Membership, useCan } from '@/components/session/session-context';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { Skeleton } from '@/components/states/skeleton';
import { type FaqEntry, useDeleteFaqEntry, useFaqEntries } from '@/lib/api/faq';
import { useApiErrorMessage } from '@/lib/api/use-api-error-message';
import { FaqCreateForm, FaqEditForm } from './faq-entry-form';
import { LoadMoreButton } from './load-more-button';

const ADD_BUTTON_ID = 'faq-add-button';
const editButtonId = (entryId: string) => `faq-edit-${entryId}`;

type EditorState =
  | Readonly<{ mode: 'create'; question: string }>
  | Readonly<{ mode: 'edit'; entryId: string }>
  | undefined;

type FaqEntriesProps = Readonly<{
  orgId: string;
  entries: readonly FaqEntry[];
  canWrite: boolean;
  editingId: string | undefined;
  onEdit: (entryId: string) => void;
  onCloseEdit: (entryId: string) => void;
  onDelete: (entry: FaqEntry) => void;
}>;

function FaqEntries({
  orgId,
  entries,
  canWrite,
  editingId,
  onEdit,
  onCloseEdit,
  onDelete,
}: FaqEntriesProps) {
  const t = useTranslations('Knowledge.faq');

  return (
    <ol aria-label={t('listLabel')} className="flex flex-col gap-3">
      {entries.map((entry) => (
        <li key={entry.id}>
          {entry.id === editingId ? (
            <FaqEditForm orgId={orgId} entry={entry} onClose={() => onCloseEdit(entry.id)} />
          ) : (
            <div className="border-border bg-card flex flex-col gap-3 rounded-xl border p-4">
              <div>
                <p className="text-base font-semibold break-words whitespace-pre-wrap">
                  {entry.question}
                </p>
                <p className="text-muted-foreground mt-2 max-w-prose text-sm leading-relaxed break-words whitespace-pre-wrap">
                  {entry.answer}
                </p>
              </div>
              {canWrite ? (
                <div className="flex gap-2">
                  <button
                    type="button"
                    id={editButtonId(entry.id)}
                    aria-label={t('editLabel', { question: entry.question })}
                    onClick={() => onEdit(entry.id)}
                    className={`${secondaryButtonClassName} max-sm:flex-1`}
                  >
                    {t('edit')}
                  </button>
                  <button
                    type="button"
                    aria-label={t('deleteLabel', { question: entry.question })}
                    onClick={() => onDelete(entry)}
                    className={`${secondaryButtonClassName} max-sm:flex-1`}
                  >
                    {t('delete')}
                  </button>
                </div>
              ) : null}
            </div>
          )}
        </li>
      ))}
    </ol>
  );
}

type FaqResultsProps = Readonly<{
  organization: Membership['organization'];
  canWrite: boolean;
  editingId: string | undefined;
  onEdit: (entryId: string) => void;
  onCloseEdit: (entryId: string) => void;
  onDelete: (entry: FaqEntry) => void;
}>;

function FaqResults({ organization, canWrite, ...editing }: FaqResultsProps) {
  const t = useTranslations('Knowledge.faq');
  const getMessage = useApiErrorMessage();
  const { data, error, refetch, hasNextPage, isFetchingNextPage, fetchNextPage } = useFaqEntries(
    organization.id,
  );

  if (data) {
    const entries = data.pages.flatMap((page) => page.items);

    if (entries.length === 0) {
      return (
        <EmptyState
          title={t('emptyTitle')}
          description={t(canWrite ? 'emptyWriterDescription' : 'emptyAgentDescription')}
        />
      );
    }

    return (
      <>
        <FaqEntries orgId={organization.id} entries={entries} canWrite={canWrite} {...editing} />
        <LoadMoreButton
          hasNextPage={hasNextPage}
          loading={isFetchingNextPage}
          onClick={() => void fetchNextPage()}
        />
      </>
    );
  }
  if (error) {
    return <ErrorState message={getMessage(error)} onRetry={() => void refetch()} />;
  }
  return <Skeleton />;
}

export function FaqEditor({
  organization,
}: Readonly<{ organization: Membership['organization'] }>) {
  const t = useTranslations('Knowledge.faq');
  const canWrite = useCan('documents:write');
  const prefill = useSearchParams().get('question');
  const [editor, setEditor] = useState<EditorState>(() =>
    canWrite && prefill !== null ? { mode: 'create', question: prefill } : undefined,
  );
  const [deleting, setDeleting] = useState<FaqEntry | undefined>(undefined);
  const deleteEntry = useDeleteFaqEntry(organization.id);
  const pendingFocusId = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (pendingFocusId.current) {
      document.getElementById(pendingFocusId.current)?.focus();
      pendingFocusId.current = undefined;
    }
  }, [editor, deleting]);

  const confirmDelete = async (entry: FaqEntry) => {
    await deleteEntry.mutateAsync(entry.id);
    pendingFocusId.current = ADD_BUTTON_ID;
  };

  const closeEditor = (focusId: string) => {
    pendingFocusId.current = focusId;
    setEditor(undefined);
  };

  return (
    <div className="flex flex-col gap-4">
      {canWrite && editor?.mode !== 'create' ? (
        <button
          type="button"
          id={ADD_BUTTON_ID}
          onClick={() => setEditor({ mode: 'create', question: '' })}
          className={`${secondaryButtonClassName} sm:self-start`}
        >
          {t('add')}
        </button>
      ) : null}
      {editor?.mode === 'create' ? (
        <FaqCreateForm
          orgId={organization.id}
          initialQuestion={editor.question}
          onClose={() => closeEditor(ADD_BUTTON_ID)}
        />
      ) : null}
      <FaqResults
        organization={organization}
        canWrite={canWrite}
        editingId={editor?.mode === 'edit' ? editor.entryId : undefined}
        onEdit={(entryId) => setEditor({ mode: 'edit', entryId })}
        onCloseEdit={(entryId) => closeEditor(editButtonId(entryId))}
        onDelete={setDeleting}
      />
      {deleting ? (
        <ConfirmDialog
          title={t('deleteTitle')}
          description={t('deleteDescription', { question: deleting.question })}
          confirmLabel={t('deleteConfirm')}
          destructive
          onConfirm={() => confirmDelete(deleting)}
          onClose={() => setDeleting(undefined)}
        />
      ) : null}
    </div>
  );
}
