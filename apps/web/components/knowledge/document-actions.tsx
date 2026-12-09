'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { LuEllipsisVertical } from 'react-icons/lu';
import { menuItemClassName } from '@/components/app-shell/menu-item-class-name';
import { usePopupMenu } from '@/components/app-shell/use-popup-menu';
import {
  canReplaceDocument,
  canReprocessDocument,
  type DocumentSummary,
  useReprocessDocument,
} from '@/lib/api/documents';
import { useApiErrorMessage } from '@/lib/api/use-api-error-message';
import { cn } from '@/lib/cn';
import { DeleteDocumentDialog } from './delete-document-dialog';
import { ReplaceDocumentDialog } from './replace-document-dialog';
import { useFixedMenuAnchor } from './use-fixed-menu-anchor';

const ITEM_SELECTOR = '[role="menuitem"]';

type ActionDialog = 'replace' | 'delete';

type DocumentActionsProps = Readonly<{
  orgId: string;
  document: Pick<DocumentSummary, 'id' | 'title' | 'sourceType' | 'status'>;
  onDeleted?: () => void;
}>;

export function DocumentActions({ orgId, document, onDeleted }: DocumentActionsProps) {
  const t = useTranslations('Knowledge.actions');
  const getMessage = useApiErrorMessage();
  const reprocess = useReprocessDocument(orgId);
  const [dialog, setDialog] = useState<ActionDialog>();
  const {
    menuId,
    open,
    close,
    toggle,
    rootRef,
    buttonRef,
    menuRef,
    onButtonKeyDown,
    onMenuKeyDown,
  } = usePopupMenu(ITEM_SELECTOR);
  const { style, measure } = useFixedMenuAnchor(buttonRef, open, () => close(false));
  const dialogWasOpen = useRef(false);

  useEffect(() => {
    if (dialog !== undefined) {
      dialogWasOpen.current = true;
    } else if (dialogWasOpen.current) {
      dialogWasOpen.current = false;
      buttonRef.current?.focus();
    }
  }, [dialog, buttonRef]);

  return (
    <div ref={rootRef} className="flex flex-col items-start gap-1">
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={t('menu', { title: document.title })}
        onClick={() => {
          measure();
          toggle();
        }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            measure();
          }
          onButtonKeyDown(event);
        }}
        className="hover:bg-muted focus-visible:ring-ring inline-flex min-h-11 min-w-11 items-center justify-center rounded-md focus-visible:ring-2 focus-visible:outline-none"
      >
        <LuEllipsisVertical aria-hidden="true" className="size-5" />
      </button>
      {open ? (
        <div
          ref={menuRef}
          id={menuId}
          role="menu"
          aria-label={t('menu', { title: document.title })}
          onKeyDown={onMenuKeyDown}
          style={style}
          className="border-border bg-card fixed z-30 flex w-48 flex-col gap-1 rounded-md border p-1 shadow-md"
        >
          {canReprocessDocument(document) ? (
            <button
              type="button"
              role="menuitem"
              tabIndex={-1}
              onClick={() => {
                close(true);
                reprocess.mutate(document.id);
              }}
              className={menuItemClassName}
            >
              {t(document.sourceType === 'url' ? 'refresh' : 'reprocess')}
            </button>
          ) : null}
          {canReplaceDocument(document) ? (
            <button
              type="button"
              role="menuitem"
              tabIndex={-1}
              onClick={() => {
                close(true);
                setDialog('replace');
              }}
              className={menuItemClassName}
            >
              {t('replace')}
            </button>
          ) : null}
          <button
            type="button"
            role="menuitem"
            tabIndex={-1}
            onClick={() => {
              close(true);
              setDialog('delete');
            }}
            className={cn(menuItemClassName, 'text-red-700 dark:text-red-300')}
          >
            {t('delete')}
          </button>
        </div>
      ) : null}
      {reprocess.isError ? (
        <p role="alert" className="text-xs text-red-700 dark:text-red-300">
          {getMessage(reprocess.error)}
        </p>
      ) : null}
      {dialog === 'replace' ? (
        <ReplaceDocumentDialog
          orgId={orgId}
          document={document}
          onClose={() => setDialog(undefined)}
        />
      ) : null}
      {dialog === 'delete' ? (
        <DeleteDocumentDialog
          orgId={orgId}
          document={document}
          onDeleted={onDeleted}
          onClose={() => setDialog(undefined)}
        />
      ) : null}
    </div>
  );
}
