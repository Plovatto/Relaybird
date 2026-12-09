import type { DocumentErrorCode, DocumentSourceType, DocumentStatus } from '@/lib/api/documents';
import en from './en.json';
import pt from './pt.json';

const statuses: Record<DocumentStatus, true> = {
  queued: true,
  processing: true,
  ready: true,
  failed: true,
};

const sourceTypes: Record<DocumentSourceType, true> = {
  pdf: true,
  docx: true,
  txt: true,
  md: true,
  url: true,
  csv: true,
  faq: true,
};

const errorCodes: Record<DocumentErrorCode, true> = {
  DOCUMENT_NO_TEXT: true,
  DOCUMENT_ENCRYPTED: true,
  DOCUMENT_TOO_LARGE: true,
  URL_BLOCKED: true,
  URL_UNREACHABLE: true,
  PLAN_LIMIT_REACHED: true,
  PROCESSING_FAILED: true,
};

const planResources = ['documents', 'storageBytes', 'chunks', 'faqEntries'];

describe.each([
  ['en', en],
  ['pt', pt],
] as const)('Knowledge messages in %s', (_locale, messages) => {
  it('RF-DOC-14 has a text for every document status', () => {
    for (const status of Object.keys(statuses)) {
      expect(messages.Knowledge.statuses).toHaveProperty(status);
    }
  });

  it('RF-DOC-13 has a text for every source type', () => {
    for (const sourceType of Object.keys(sourceTypes)) {
      expect(messages.Knowledge.sourceTypes).toHaveProperty(sourceType);
    }
  });

  it('RF-DOC-14 has a text for every document failure code', () => {
    for (const code of Object.keys(errorCodes)) {
      expect(messages.Knowledge.errors).toHaveProperty(code);
    }
  });

  it('RF-DOC-01 has a text for every plan limit resource', () => {
    for (const resource of planResources) {
      expect(messages.Knowledge.upload.resources).toHaveProperty(resource);
    }
  });
});
