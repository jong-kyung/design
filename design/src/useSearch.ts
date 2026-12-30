import { TypeaheadDataSource, TypeaheadDataSourceEntry } from '@nkzw/typeahead/core';
import { useMemo, useState } from 'react';

export type SearchOptions<T> = {
  getKeywords?: (item: T) => ReadonlyArray<string>;
  getLabel: (item: T) => string;
  /** Append literal matches after ranked word prefixes. Defaults to true. */
  substringFallback?: boolean;
} & ({ onChange: (query: string) => void; query: string } | { onChange?: never; query?: never });

export function useSearch<T>(
  items: ReadonlyArray<T>,
  {
    getKeywords,
    getLabel,
    onChange,
    query: controlled,
    substringFallback = true,
  }: SearchOptions<T>,
) {
  const [draft, setDraft] = useState('');
  const query = controlled ?? draft;
  const term = query.trim();
  const active = !!term;
  const index = useMemo(() => {
    if (!active) {
      return null;
    }
    const source = new TypeaheadDataSource<T>(null, items.length);
    const text: Array<string> | null = substringFallback ? [] : null;
    const entries = items.map((item, i) => {
      const label = getLabel(item);
      const keywords = getKeywords?.(item);
      text?.push([label, ...(keywords ?? [])].join(' ').toLowerCase());
      return new TypeaheadDataSourceEntry(label, String(i), item, keywords);
    });
    source.addEntries(entries);
    return { entries, source, text };
  }, [active, getKeywords, getLabel, items, substringFallback]);

  const results = useMemo(() => {
    if (!index) {
      return items;
    }
    const matches = index.source.getQueryResults(term);
    const ranked = matches.map((entry) => entry.data);
    if (index.text && matches.length < items.length) {
      const seen = new Set(matches);
      const needle = term.toLowerCase();
      index.text.forEach((text, i) => {
        if (!seen.has(index.entries[i]) && text.includes(needle)) {
          ranked.push(items[i]);
        }
      });
    }
    return ranked;
  }, [index, items, term]);
  return { query, results, setQuery: onChange ?? setDraft };
}
