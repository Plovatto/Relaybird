'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { SearchInput } from '@/components/forms/search-input';
import { useDebouncedValue } from '@/lib/use-debounced-value';

export const INBOX_SEARCH_DEBOUNCE_MS = 300;

type InboxSearchProps = Readonly<{
  query: string;
  onChange: (value: string) => void;
}>;

export function InboxSearch({ query, onChange }: InboxSearchProps) {
  const t = useTranslations('Inbox');
  const [input, setInput] = useState(query);
  const debounced = useDebouncedValue(input.trim(), INBOX_SEARCH_DEBOUNCE_MS);
  const lastSent = useRef(query);

  useEffect(() => {
    if (debounced !== lastSent.current) {
      lastSent.current = debounced;
      onChange(debounced);
    }
  }, [debounced, onChange]);

  return (
    <SearchInput
      label={t('searchLabel')}
      placeholder={t('searchPlaceholder')}
      value={input}
      onChange={setInput}
    />
  );
}
