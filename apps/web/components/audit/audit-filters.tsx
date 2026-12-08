'use client';

import { useTranslations } from 'next-intl';
import { SelectField } from '@/components/forms/select-field';
import { TextField } from '@/components/forms/text-field';
import type { AuditEventType } from '@/lib/api/audit';
import { AUDIT_EVENT_LABEL_KEYS, AUDIT_EVENT_TYPES } from './audit-event-types';

export type AuditFilterValues = Readonly<{
  type: AuditEventType | '';
  from: string;
  to: string;
}>;

type AuditFiltersProps = Readonly<{
  values: AuditFilterValues;
  onChange: (values: AuditFilterValues) => void;
}>;

export function AuditFilters({ values, onChange }: AuditFiltersProps) {
  const t = useTranslations('AuditLog');

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <SelectField
        label={t('filters.type')}
        value={values.type}
        onChange={(event) =>
          onChange({ ...values, type: event.target.value as AuditEventType | '' })
        }
      >
        <option value="">{t('filters.allTypes')}</option>
        {AUDIT_EVENT_TYPES.map((type) => (
          <option key={type} value={type}>
            {t(`types.${AUDIT_EVENT_LABEL_KEYS[type]}`)}
          </option>
        ))}
      </SelectField>
      <TextField
        type="date"
        label={t('filters.from')}
        value={values.from}
        max={values.to || undefined}
        onChange={(event) => onChange({ ...values, from: event.target.value })}
      />
      <TextField
        type="date"
        label={t('filters.to')}
        value={values.to}
        min={values.from || undefined}
        onChange={(event) => onChange({ ...values, to: event.target.value })}
      />
    </div>
  );
}
