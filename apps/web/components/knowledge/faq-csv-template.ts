import { downloadTextFile } from '@/components/recovery-codes/download-text-file';

export const FAQ_CSV_TEMPLATE_FILENAME = 'faq-template.csv';
export const FAQ_CSV_TEMPLATE = 'question,answer\n';

export function downloadFaqCsvTemplate() {
  downloadTextFile(FAQ_CSV_TEMPLATE_FILENAME, FAQ_CSV_TEMPLATE);
}
