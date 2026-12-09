'use client';

import { DocumentImports } from './document-imports';
import { UploadDropzone } from './upload-dropzone';
import { UploadQueue } from './upload-queue';
import { useUploadQueue } from './use-upload-queue';

export function DocumentUpload({ orgId }: Readonly<{ orgId: string }>) {
  const { entries, add, clearFinished, hasFinished } = useUploadQueue(orgId);

  return (
    <div className="flex flex-col gap-3">
      <UploadDropzone onFiles={add} />
      <DocumentImports orgId={orgId} />
      <UploadQueue entries={entries} hasFinished={hasFinished} onClearFinished={clearFinished} />
    </div>
  );
}
