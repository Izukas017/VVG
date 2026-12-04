import { Node, mergeAttributes } from '@tiptap/core'

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    secret: { toggleSecret: () => ReturnType }
  }
}

/** Bloque "Solo para el máster": se queda fuera al exportar para jugadores. */
export const Secret = Node.create({
  name: 'secret',
  group: 'block',
  content: 'block+',
  defining: true,
  parseHTML: () => [{ tag: 'div[data-secret]' }],
  renderHTML: ({ HTMLAttributes }) => ['div', mergeAttributes(HTMLAttributes, { 'data-secret': '', class: 'secret' }), 0],
  addCommands() {
    return {
      toggleSecret: () => ({ editor, commands }) =>
        editor.isActive('secret') ? commands.lift('secret') : commands.wrapIn('secret'),
    }
  },
})
