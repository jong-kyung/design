import { isolateHistory } from '@codemirror/commands';
import { getIndentUnit, syntaxTree } from '@codemirror/language';
import {
  EditorSelection,
  Text,
  type EditorState,
  type ChangeSpec,
  type SelectionRange,
} from '@codemirror/state';
import { EditorView, keymap, type Command, type KeyBinding } from '@codemirror/view';
import { pastedURL, type LinkTarget } from './LinkPopup.js';

function enclosing(state: EditorState, name: string, { from, to } = state.selection.main) {
  const start = syntaxTree(state).resolveInner(from, 1);
  for (let node: typeof start | null = start; node; node = node.parent) {
    if (node.name === name && node.to >= to) {
      return node;
    }
  }
  return null;
}

function apply(view: EditorView, changes: ChangeSpec, selection: EditorSelection) {
  if (view.state.readOnly) {
    return false;
  }
  view.dispatch({
    annotations: isolateHistory.of('full'),
    changes,
    scrollIntoView: true,
    selection,
    userEvent: 'input.format',
  });
  return true;
}

function format(
  view: EditorView,
  edit: (range: SelectionRange) => { changes?: ChangeSpec; range: SelectionRange } | null,
) {
  const { state } = view;
  let handled = false;
  const { changes, selection } = state.changeByRange((range) => {
    const result = edit(range);
    if (!result) {
      return { range };
    }
    handled = true;
    return result;
  });
  return handled && apply(view, changes, selection);
}

function backticks(text: string, min: number) {
  for (const run of text.matchAll(/`+/g)) {
    min = Math.max(min, run[0].length + 1);
  }
  return '`'.repeat(min);
}

function inline(name: string, delimiter: string): Command {
  return (view) => {
    const { state } = view;
    return format(view, (range) => {
      const backwards = range.head < range.anchor;
      const node = enclosing(state, name, range);
      if (node?.firstChild && node.lastChild) {
        const left = node.firstChild.to;
        const right = node.lastChild.from;
        if (range.empty && range.head === right) {
          // Finish typing a mark without stripping it from the text just entered.
          return { range: EditorSelection.cursor(node.to) };
        }
        const position = (pos: number) => Math.max(left, Math.min(pos, right)) - left + node.from;
        return {
          changes: [
            { from: node.from, to: left },
            { from: right, to: node.to },
          ],
          range: EditorSelection.range(position(range.anchor), position(range.head)),
        };
      }
      if (inCode(state, range)) {
        return null;
      }
      const raw = state.doc.sliceString(range.from, range.to);
      const text = raw.trim();
      const from = range.from + (text ? raw.indexOf(text) : 0);
      const to = from + text.length;
      const size = delimiter.length;
      // An empty pair isn't recognized by the parser yet.
      if (
        range.empty &&
        from >= size &&
        state.doc.sliceString(from - size, to + size) === delimiter.repeat(2)
      ) {
        return {
          changes: { from: from - size, to: to + size },
          range: EditorSelection.cursor(from - size),
        };
      }
      const mark = name === 'InlineCode' ? backticks(text, 1) : delimiter;
      const pad = name === 'InlineCode' && /^`|`$/.test(text) ? ' ' : '';
      const start = from + mark.length + pad.length;
      const end = start + text.length;
      return {
        changes: { from, insert: Text.of((mark + pad + text + pad + mark).split('\n')), to },
        range: backwards ? EditorSelection.range(end, start) : EditorSelection.range(start, end),
      };
    });
  };
}

function inCode(state: EditorState, range: SelectionRange) {
  return (
    enclosing(state, 'InlineCode', range) ||
    enclosing(state, 'FencedCode', range) ||
    enclosing(state, 'CodeBlock', range)
  );
}

function selectedLines(state: EditorState, { from, to }: SelectionRange) {
  const start = state.doc.lineAt(from).number;
  const end = state.doc.lineAt(Math.max(from, to - 1)).number;
  return Array.from({ length: end - start + 1 }, (_, i) => state.doc.line(start + i));
}

function editLines(view: EditorView, changes: ChangeSpec) {
  const changeSet = view.state.changes(changes);
  const { mainIndex, ranges } = view.state.selection;
  return apply(
    view,
    changeSet,
    EditorSelection.create(
      ranges.map(({ anchor, head }) =>
        EditorSelection.range(changeSet.mapPos(anchor, 1), changeSet.mapPos(head, 1)),
      ),
      mainIndex,
    ),
  );
}

function indent(outdent: boolean): Command {
  return (view) => {
    const { state } = view;
    if (state.readOnly) {
      return false;
    }
    const changes = new Map<number, ChangeSpec>();
    for (const range of state.selection.ranges) {
      const lines = selectedLines(state, range);
      const first = lines[0];
      const offset = first.text.length - first.text.trimStart().length;
      const marker = syntaxTree(state).resolveInner(first.from + offset, 1);
      const item = marker.parent;
      let width = getIndentUnit(state);
      if (marker.name === 'ListMark' && item?.name === 'ListItem') {
        // Align with the previous item's content or the parent item's marker.
        // A numbered marker can take more than two columns.
        const target = (outdent ? item.parent?.parent : item.prevSibling)?.getChild('ListMark');
        if (target) {
          const line = state.doc.lineAt(target.from);
          const after = line.text.slice(target.to - line.from);
          const spaces = Math.max(1, after.length - after.trimStart().length);
          const distance = outdent
            ? offset - (target.from - line.from)
            : target.to - line.from + spaces - offset;
          if (distance > 0) {
            width = distance;
          }
        }

        // Move continuation lines and nested items with their selected parents.
        let last = item;
        while (last.nextSibling?.name === 'ListItem' && last.nextSibling.from < range.to) {
          last = last.nextSibling;
        }
        const stop = state.doc.lineAt(last.to).number;
        for (let i = first.number + lines.length; i <= stop; i++) {
          lines.push(state.doc.line(i));
        }
      }
      for (const { from, text } of lines) {
        if (!changes.has(from) && (lines.length === 1 || text.length)) {
          changes.set(
            from,
            outdent
              ? { from, to: from + Math.min(width, text.length - text.trimStart().length) }
              : { from, insert: ' '.repeat(width) },
          );
        }
      }
    }
    return editLines(view, [...changes.values()]);
  };
}

const list = /^(?:[-*+]|\d+[.)])\s+(?:\[[ xX]\]\s+)?/;
function prefix(
  pattern: RegExp,
  marker: string | ((index: number) => string),
  replace = pattern,
): Command {
  return (view) => {
    const { state } = view;
    const lines = state.selection.ranges
      .flatMap((range) => (inCode(state, range) ? [] : selectedLines(state, range)))
      .filter((line, i, all) => line.from !== all[i - 1]?.from);
    if (!lines.length) {
      return false;
    }
    const remove = lines.every(({ text }) => pattern.test(text.trimStart()));
    const changes = lines.map(({ from, text }, i) => {
      const content = text.trimStart();
      const start = from + text.length - content.length;
      const length = content.match(replace)?.[0].length ?? 0;
      const insert = remove ? '' : typeof marker === 'string' ? marker : marker(i);
      return { from: start, insert, to: start + length };
    });
    return editLines(view, changes);
  };
}

const fence: Command = (view) => {
  const { state } = view;
  let covered = -1;
  return format(view, (range) => {
    const existing = enclosing(state, 'FencedCode', range);
    if (existing) {
      const open = state.doc.lineAt(existing.from);
      const close = state.doc.lineAt(existing.to);
      if (open.from < covered) {
        return null;
      }
      covered = close.to;
      if (open.number === close.number || !/^\s*(?:`{3,}|~{3,})\s*$/.test(close.text)) {
        return null;
      }
      const text = state.doc.slice(open.to + 1, Math.max(open.to + 1, close.from - 1));
      return {
        changes: { from: open.from, insert: text, to: close.to },
        range: EditorSelection.range(open.from, open.from + text.length),
      };
    }
    const lines = selectedLines(state, range);
    const from = lines[0].from;
    const to = lines.at(-1)!.to;
    if (from < covered) {
      return null;
    }
    covered = to;
    const text = state.doc.sliceString(from, to);
    const ticks = backticks(text, 3);
    const start = from + ticks.length + 1;
    return {
      changes: { from, insert: Text.of([ticks, ...lines.map((line) => line.text), ticks]), to },
      range: EditorSelection.range(start, start + text.length),
    };
  });
};

function linkTarget(view: EditorView): LinkTarget {
  const { contentDOM, state } = view;
  const destination = enclosing(state, 'Link')?.getChild('URL');
  const { from } = state.selection.main;
  return {
    anchor: {
      contextElement: contentDOM,
      getBoundingClientRect() {
        const rect = state.doc === view.state.doc && view.coordsAtPos(from);
        return rect
          ? new DOMRect(rect.left, rect.top, rect.right - rect.left, rect.bottom - rect.top)
          : contentDOM.getBoundingClientRect();
      },
    },
    apply(url, label) {
      if (state.doc !== view.state.doc || !view.dom.isConnected || view.state.readOnly) {
        return;
      }
      const href = url?.replaceAll(/[()]/g, String.raw`\$&`);
      let covered = -1;
      format(view, (range) => {
        if (range.from < covered || inCode(state, range)) {
          return null;
        }
        const link = enclosing(state, 'Link', range);
        const urlNode = link?.getChild('URL');
        const end = link?.getChildren('LinkMark')[1];
        if (link && end && urlNode) {
          covered = link.to;
          if (href) {
            const pos = link.to + href.length - (urlNode.to - urlNode.from);
            return {
              changes: { from: urlNode.from, insert: href, to: urlNode.to },
              range: EditorSelection.cursor(pos),
            };
          }
          const inner = state.doc.slice(link.from + 1, end.from);
          return {
            changes: { from: link.from, insert: inner, to: link.to },
            range: EditorSelection.range(link.from, link.from + inner.length),
          };
        }
        if (!href) {
          return null;
        }
        const { from, to } = range;
        const text = state.doc.sliceString(from, to);
        const title = text.trim() || label;
        const left = from + (text.trim() ? text.indexOf(title) : 0);
        const right = text.trim() ? left + title.length : to;
        const insert = '[' + title.replaceAll(/(?<!\\)[[\]]/g, String.raw`\$&`) + '](' + href + ')';
        return {
          changes: { from: left, insert: Text.of(insert.split('\n')), to: right },
          range: EditorSelection.cursor(left + insert.length),
        };
      });
    },
    container: contentDOM.closest<HTMLElement>(
      'dialog, [data-nkzw], [data-nkzw-accent], [data-nkzw-shape]',
    ),
    focus: () => view.focus(),
    href: destination
      ? state.doc.sliceString(destination.from, destination.to).replaceAll(/\\([()])/g, '$1')
      : '',
  };
}

export function sourceCommands(openLink: (target: LinkTarget) => void) {
  const headings = /^#{1,6}(?:\s+|$)/;
  const shortcuts: Array<KeyBinding> = [
    { key: 'Tab', run: indent(false), shift: indent(true) },
    { key: 'Mod-b', run: inline('StrongEmphasis', '**') },
    { key: 'Mod-i', run: inline('Emphasis', '*') },
    { key: 'Mod-e', run: inline('InlineCode', '`') },
    { key: 'Mod-Shift-s', run: inline('Strikethrough', '~~') },
    { key: 'Mod-Shift-b', run: prefix(/^>\s?/, '> ') },
    { key: 'Mod-Shift-7', run: prefix(/^\d+[.)]\s+/, (i) => i + 1 + '. ', list) },
    { key: 'Mod-Shift-8', run: prefix(/^[-*+]\s+(?!\[[ xX]\]\s)/, '- ', list) },
    { key: 'Mod-Shift-9', run: prefix(/^[-*+]\s+\[[ xX]\]\s+/, '- [ ] ', list) },
    { key: 'Mod-Alt-c', run: fence },
    { key: 'Mod-Alt-0', run: prefix(headings, '') },
    ...Array.from({ length: 6 }, (_, i) => ({
      key: 'Mod-Alt-' + (i + 1),
      run: prefix(
        new RegExp('^#{' + (i + 1) + String.raw`}(?:\s+|$)`),
        '#'.repeat(i + 1) + ' ',
        headings,
      ),
    })),
    {
      key: 'Mod-k',
      run: (view) => {
        if (view.state.readOnly || inCode(view.state, view.state.selection.main)) {
          return false;
        }
        openLink(linkTarget(view));
        return true;
      },
    },
  ];
  return [
    keymap.of(shortcuts),
    EditorView.domEventHandlers({
      paste(event, view) {
        const { state } = view;
        if (state.readOnly || event.clipboardData?.files.length) {
          return false;
        }
        const href = pastedURL(event.clipboardData?.getData('text/plain'));
        if (
          !href ||
          state.selection.ranges.some(
            (range) =>
              range.empty ||
              !state.doc.sliceString(range.from, range.to).trim() ||
              inCode(state, range),
          )
        ) {
          return false;
        }
        linkTarget(view).apply(href, '');
        return true;
      },
    }),
  ];
}
