import { Extension } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { transliterate } from '@/utils/gujaratiPhonetic';

const gujaratiInputKey = new PluginKey('gujaratiPhonetic');

const COMMIT_KEYS = new Set([' ', 'Enter', 'Tab', 'Escape', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'Delete', 'PageUp', 'PageDown']);

function clearBuffer(storage) {
  storage.buffer = '';
  storage.renderedLength = 0;
}

/** True when the caret sits after an unclosed {{ merge token. */
function insideMergeToken(state, pos) {
  const $pos = state.doc.resolve(pos);
  const before = $pos.parent.textBetween(0, $pos.parentOffset, '\n', '\n');
  const open = before.lastIndexOf('{{');
  if (open === -1) return false;
  return before.lastIndexOf('}}') < open;
}

function bufferMatches(state, from, storage) {
  if (!storage.renderedLength) return true;
  const start = from - storage.renderedLength;
  if (start < 0) return false;
  return state.doc.textBetween(start, from) === transliterate(storage.buffer);
}

/**
 * Phonetic Gujarati input. Latin letters replace the previous conversion of the
 * current word. Backspace drops one Latin letter and redraws. Space, punctuation,
 * arrows, click and paste leave the Gujarati in place and clear the buffer.
 */
export const GujaratiPhonetic = Extension.create({
  name: 'gujaratiPhonetic',

  addStorage() {
    return { enabled: false, buffer: '', renderedLength: 0 };
  },

  addProseMirrorPlugins() {
    const storage = this.storage;
    return [
      new Plugin({
        key: gujaratiInputKey,
        view() {
          return {
            update(view) {
              if (!storage.buffer) return;
              const { from, empty } = view.state.selection;
              if (!empty || !bufferMatches(view.state, from, storage)) clearBuffer(storage);
            },
          };
        },
        props: {
          handleTextInput(view, from, to, text) {
            if (!storage.enabled || view.composing) return false;
            if (/[\u0A80-\u0AFF]/.test(text)) {
              clearBuffer(storage);
              return false;
            }
            if (!/^[a-zA-Z]+$/.test(text)) {
              clearBuffer(storage);
              return false;
            }
            if (insideMergeToken(view.state, from)) return false;

            let start = from;
            let nextBuffer = text;
            if (from === to && bufferMatches(view.state, from, storage) && storage.buffer) {
              start = from - storage.renderedLength;
              nextBuffer = storage.buffer + text;
            }
            const rendered = transliterate(nextBuffer);
            storage.buffer = nextBuffer;
            storage.renderedLength = rendered.length;
            view.dispatch(view.state.tr.insertText(rendered, start, to));
            return true;
          },
          handleKeyDown(view, event) {
            if (!storage.enabled || event.isComposing || view.composing) return false;
            if ((event.metaKey || event.ctrlKey || event.altKey) && event.key !== 'Backspace') {
              if (event.key === 'z' || event.key === 'y' || event.key === 'Z') clearBuffer(storage);
              return false;
            }
            if (event.key === 'Backspace' && storage.buffer && view.state.selection.empty) {
              const { from } = view.state.selection;
              if (!bufferMatches(view.state, from, storage)) {
                clearBuffer(storage);
                return false;
              }
              const nextBuffer = storage.buffer.slice(0, -1);
              const start = from - storage.renderedLength;
              const rendered = transliterate(nextBuffer);
              storage.buffer = nextBuffer;
              storage.renderedLength = rendered.length;
              view.dispatch(view.state.tr.insertText(rendered, start, from));
              return true;
            }
            if (COMMIT_KEYS.has(event.key) || (event.key.length === 1 && /[^\w]/.test(event.key))) {
              clearBuffer(storage);
            }
            return false;
          },
          handleClick() {
            clearBuffer(storage);
            return false;
          },
          handlePaste() {
            clearBuffer(storage);
            return false;
          },
        },
      }),
    ];
  },
});
