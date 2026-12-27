import { SearchCursor, selectNextOccurrence } from '@codemirror/search';
import { EditorSelection, EditorState, type SelectionRange } from '@codemirror/state';
import {
  EditorView,
  keymap,
  layer,
  RectangleMarker,
  rectangularSelection,
  type Command,
} from '@codemirror/view';

// Match the safety limit used by CodeMirror's selectSelectionMatches.
const maxRanges = 1000;

const selectMatches: Command = ({ dispatch, state }) => {
  const { main } = state.selection;
  const target = main.empty ? state.wordAt(main.head) : main;
  if (!target) {
    return false;
  }
  const ranges: Array<SelectionRange> = [];
  let primary = 0;
  for (const { from, to } of new SearchCursor(
    state.doc,
    state.doc.sliceString(target.from, target.to),
  )) {
    if (main.empty) {
      const word = state.wordAt(from);
      if (word?.from !== from || word.to !== to) {
        continue;
      }
    }
    if (ranges.length >= maxRanges) {
      return false;
    }
    if (from === target.from) {
      primary = ranges.length;
    }
    ranges.push(EditorSelection.range(from, to));
  }
  if (!ranges.length) {
    return false;
  }
  dispatch(
    state.update({
      selection: EditorSelection.create(ranges, primary),
      userEvent: 'select.search.matches',
    }),
  );
  return true;
};

const lineEnds: Command = ({ dispatch, state }) => {
  const cursors: Array<SelectionRange> = [];
  for (const { from, to } of state.selection.ranges) {
    const last = state.doc.lineAt(Math.max(from, to - 1)).number;
    for (let n = state.doc.lineAt(from).number; n <= last; n++) {
      if (cursors.length >= maxRanges) {
        return false;
      }
      cursors.push(EditorSelection.cursor(Math.min(state.doc.line(n).to, to)));
    }
  }
  dispatch(state.update({ selection: EditorSelection.create(cursors), userEvent: 'select' }));
  return true;
};

export const sourceSelections = [
  EditorState.allowMultipleSelections.of(true),
  EditorView.clickAddsSelectionRange.of((event) => event.altKey && !event.shiftKey),
  rectangularSelection({
    eventFilter: (event) => event.button === 0 && event.altKey && event.shiftKey,
  }),
  // Leave the primary selection native, including touch handles and IME composition.
  layer({
    above: true,
    markers(view) {
      const { main, ranges } = view.state.selection;
      return ranges.flatMap((range) =>
        range === main
          ? []
          : RectangleMarker.forRange(
              view,
              range.empty ? 'nkzw-md-cursor' : 'nkzw-md-selection',
              range,
            ),
      );
    },
    update: (update) => update.selectionSet || update.docChanged || update.viewportChanged,
  }),
  keymap.of([
    { key: 'Mod-d', preventDefault: true, run: selectNextOccurrence },
    { key: 'Mod-Shift-l', mac: 'Ctrl-Meta-g', preventDefault: true, run: selectMatches },
    // Option+Shift+I can produce a different character or a dead key on macOS.
    {
      any: (view, event) =>
        event.code === 'KeyI' &&
        event.shiftKey &&
        event.altKey &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.isComposing &&
        lineEnds(view),
    },
  ]),
];
