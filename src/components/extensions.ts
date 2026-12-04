import StarterKit from '@tiptap/starter-kit'
import Image from '@tiptap/extension-image'
import Highlight from '@tiptap/extension-highlight'
import TextAlign from '@tiptap/extension-text-align'
import { TableKit } from '@tiptap/extension-table'
import { Secret } from './secret'

/** Extensiones comunes al editor y a la exportación para jugadores (sin las menciones). */
export const baseExtensions = [
  StarterKit.configure({ link: { openOnClick: false, autolink: true, HTMLAttributes: { rel: 'noopener noreferrer', target: '_blank' } } }),
  Image.configure({ allowBase64: true, HTMLAttributes: { class: 'entry-img' } }),
  Highlight,
  TextAlign.configure({ types: ['heading', 'paragraph'] }),
  TableKit.configure({ table: { resizable: false } }),
  Secret,
]
