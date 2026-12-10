import { type Locale, routing } from '@/i18n/routing';
import { SelectField, type SelectFieldProps } from './select-field';

type LocaleSelectFieldProps = Omit<SelectFieldProps, 'children'> &
  Readonly<{
    optionLabel: (locale: Locale) => string;
  }>;

export function LocaleSelectField({ optionLabel, ...selectFieldProps }: LocaleSelectFieldProps) {
  return (
    <SelectField {...selectFieldProps}>
      {routing.locales.map((locale) => (
        <option key={locale} value={locale}>
          {optionLabel(locale)}
        </option>
      ))}
    </SelectField>
  );
}
