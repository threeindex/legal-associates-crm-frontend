import { Extension } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';

const TOKEN = /\{\{\s*[a-zA-Z0-9_]+\s*\}\}/g;

/** Highlights {{merge_field}} tokens inside the editor without changing the document. */
export const MergeFieldHighlight = Extension.create({
  name: 'mergeFieldHighlight',
  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey('mergeFieldHighlight'),
        props: {
          decorations(state) {
            const decorations = [];
            state.doc.descendants((node, pos) => {
              if (!node.isText) return;
              TOKEN.lastIndex = 0;
              let match = TOKEN.exec(node.text);
              while (match) {
                decorations.push(Decoration.inline(pos + match.index, pos + match.index + match[0].length, { class: 'merge-field' }));
                match = TOKEN.exec(node.text);
              }
            });
            return DecorationSet.create(state.doc, decorations);
          },
        },
      }),
    ];
  },
});
