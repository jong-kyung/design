import type { ReactNode } from 'react';
import { templates } from './messages.js';

export type MockupOption = { description?: string; id: string; label: string };
export type MockupDecision = {
  icon?: ReactNode;
  id: string;
  options: ReadonlyArray<MockupOption>;
  recommendation?: { option: string; reason: string };
  revision: string;
  task: string;
  title: string;
};
export type MockupReview = { decisions: ReadonlyArray<MockupDecision>; id: string; title: string };
export type MockupComment = {
  /** Stable author-provided key, or the element's path through the preview. */
  anchor?: string;
  composition?: Record<string, string>;
  height: number;
  id: string;
  path?: Array<number>;
  target: string;
  text: string;
  u: number;
  v: number;
  variant: string;
  width: number;
  /** Original CSS pixels, plus fractions within the target for responsive previews. */
  x: number;
  y: number;
};
export type Entry = {
  choice?: string;
  comments?: Array<MockupComment>;
  note?: string;
  revise?: boolean;
};
export type Records = Record<string, Entry>;

const identifier = /^[a-zA-Z0-9_-]+$/;
function valid(value: unknown): value is string {
  return typeof value === 'string' && identifier.test(value);
}
function checkIds(items: ReadonlyArray<{ id: string }>) {
  if (
    !items.length ||
    items.some((item) => !valid(item.id)) ||
    new Set(items.map((item) => item.id)).size !== items.length
  ) {
    throw Error('Provide a nonempty list with unique mockup IDs.');
  }
}
export function validate(review: MockupReview) {
  checkIds([review]);
  checkIds(review.decisions);
  for (const decision of review.decisions) {
    if (!valid(decision.revision)) {
      throw Error('Use a stable revision ID for ' + decision.title);
    }
    checkIds(decision.options);
    const { recommendation } = decision;
    if (
      recommendation !== undefined &&
      (!decision.options.some((item) => item.id === recommendation.option) ||
        !recommendation.reason?.trim())
    ) {
      throw Error('Recommend an existing option and give a reason for ' + decision.title);
    }
  }
}

function validComments(value: unknown): value is Array<MockupComment> {
  if (!Array.isArray(value)) {
    return false;
  }
  const seen = new Set<string>();
  for (const c of value) {
    if (
      !c ||
      !valid(c.id) ||
      seen.has(c.id) ||
      !valid(c.variant) ||
      typeof c.text !== 'string' ||
      !c.text.trim() ||
      typeof c.target !== 'string' ||
      (c.anchor !== undefined && typeof c.anchor !== 'string') ||
      (c.path !== undefined &&
        (!Array.isArray(c.path) ||
          c.path.some((i: number) => !Number.isSafeInteger(i) || i < 0))) ||
      ![c.x, c.y, c.width, c.height, c.u, c.v].every(Number.isFinite) ||
      c.width <= 0 ||
      c.height <= 0 ||
      c.x < 0 ||
      c.y < 0 ||
      c.x > c.width ||
      c.y > c.height ||
      c.u < 0 ||
      c.u > 1 ||
      c.v < 0 ||
      c.v > 1 ||
      (c.composition !== undefined &&
        (!c.composition ||
          typeof c.composition !== 'object' ||
          Array.isArray(c.composition) ||
          Object.entries(c.composition).some(([key, id]) => !valid(key) || !valid(id))))
    ) {
      return false;
    }
    seen.add(c.id);
  }
  return true;
}

export function parseRecords(raw: unknown) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw Error();
  }
  const records: Array<[string, Entry]> = [];
  for (const [key, item] of Object.entries(raw)) {
    const parts = key.split('/');
    if (
      parts.length !== 2 ||
      !parts.every(valid) ||
      !item ||
      typeof item !== 'object' ||
      Array.isArray(item)
    ) {
      throw Error();
    }
    const { choice, comments, note, revise } = item;
    if (
      (choice !== undefined && !valid(choice)) ||
      (comments !== undefined && !validComments(comments)) ||
      (note !== undefined && typeof note !== 'string') ||
      (revise !== undefined && typeof revise !== 'boolean') ||
      (choice && revise)
    ) {
      throw Error();
    }
    if (choice || comments?.length || note || revise) {
      records.push([key, { choice, comments, note, revise }]);
    }
  }
  return Object.fromEntries(records);
}

export function readExport(review: MockupReview, raw: unknown) {
  if (
    !raw ||
    typeof raw !== 'object' ||
    !('schema' in raw) ||
    raw.schema !== 1 ||
    !('review' in raw) ||
    raw.review !== review.id ||
    !('records' in raw)
  ) {
    throw Error();
  }
  return parseRecords(raw.records);
}

// Letters describe the current presentation. Saved reviews always use semantic IDs.
function withLetter(option: MockupOption, index: number) {
  let letter = '';
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) {
    letter = String.fromCharCode(65 + ((n - 1) % 26)) + letter;
  }
  return { ...option, letter, name: letter + ' · ' + option.label };
}

export function summarize(
  review: MockupReview,
  records: Records,
  m: Record<'changesRequested' | 'updated' | 'open', string> = templates,
) {
  const rows = review.decisions.map((source) => {
    const options = source.options.map(withLetter);
    const decision = { ...source, options };
    const { id, recommendation, revision, title } = decision;
    const recommended = options.find((item) => item.id === recommendation?.option);
    const key = id + '/' + revision;
    const entry = records[key] ?? {};
    const selected = options.find((option) => option.id === entry.choice);
    const previous = Object.keys(records)
      .reverse()
      .find((name) => name.startsWith(id + '/') && name !== key);
    const prior = entry.choice && !selected ? entry : previous ? records[previous] : undefined;
    const status = entry.revise ? 'revise' : selected ? 'chosen' : prior ? 'updated' : 'open';
    const state =
      selected?.name ?? (entry.revise ? m.changesRequested : prior ? m.updated : m.open);
    return {
      data: {
        choice: selected?.id ?? null,
        comments: entry.comments ?? [],
        id,
        label: selected?.label ?? null,
        letter: selected?.letter ?? null,
        note: entry.note ?? '',
        recommendation:
          recommended && recommendation
            ? { ...recommendation, label: recommended.label, letter: recommended.letter }
            : null,
        revision,
        status,
        title,
      },
      decision,
      entry,
      key,
      prior,
      selected,
      state,
    };
  });
  const choices: Record<string, string> = Object.fromEntries(
    rows.map(({ decision, selected }) => [decision.id, (selected ?? decision.options[0]).id]),
  );
  const summary = [
    review.title,
    ...rows.map(({ data, decision, state }) =>
      [
        decision.title + ' — ' + state,
        data.note,
        ...data.comments.map((c) => {
          const view = c.composition
            ? JSON.stringify(c.composition)
            : (decision.options.find((option) => option.id === c.variant)?.name ?? c.variant);
          return (
            view +
            ' · ' +
            c.target +
            ' (' +
            c.x +
            ', ' +
            c.y +
            ' / ' +
            c.width +
            ' × ' +
            c.height +
            ') — ' +
            c.text
          );
        }),
      ]
        .filter(Boolean)
        .join('\n'),
    ),
  ].join('\n\n');
  return {
    choices,
    exportData: { decisions: rows.map((row) => row.data), records, review: review.id, schema: 1 },
    rows,
    summary,
  };
}
