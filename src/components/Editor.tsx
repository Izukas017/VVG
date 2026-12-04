import { useEditor, EditorContent, ReactRenderer, type JSONContent } from '@tiptap/react'
import Placeholder from '@tiptap/extension-placeholder'
import Mention from '@tiptap/extension-mention'
import type { SuggestionProps, SuggestionKeyDownProps } from '@tiptap/suggestion'
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlignCenter, AlignLeft, Bold, EyeOff, Heading1, Heading2, Highlighter, ImagePlus, Italic, Link2, List, ListOrdered, Quote,
  Strikethrough, Minus, Table as TableIcon, Underline as UnderlineIcon,
} from 'lucide-react'
import { baseExtensions } from './extensions'
import { fileToDataURL } from '../util'
import { db } from '../db'
import type { Entry } from '../types'
import { TypeIcon } from './TypeIcon'

type Item = Pick<Entry, 'id' | 'title' | 'type'>

const MentionList = forwardRef<{ onKeyDown: (p: SuggestionKeyDownProps) => boolean }, SuggestionProps<Item>>(
  (props, ref) => {
    const [sel, setSel] = useState(0)
    useEffect(() => setSel(0), [props.items])
    const pick = (i: number) => {
      const it = props.items[i]
      if (it) props.command({ id: it.id, label: it.title })
    }
    useImperativeHandle(ref, () => ({
      onKeyDown: ({ event }) => {
        if (event.key === 'ArrowUp') { setSel(s => (s + props.items.length - 1) % Math.max(props.items.length, 1)); return true }
        if (event.key === 'ArrowDown') { setSel(s => (s + 1) % Math.max(props.items.length, 1)); return true }
        if (event.key === 'Enter') { pick(sel); return true }
        return false
      },
    }))
    return (
      <div className="panel w-72 rounded-lg p-1">
        {props.items.length === 0 && <div className="px-3 py-2 text-[15px] italic text-dim">Ninguna entrada se llama así</div>}
        {props.items.map((it, i) => (
          <button key={it.id} onMouseDown={e => { e.preventDefault(); pick(i) }}
            className={`flex w-full items-center gap-2.5 rounded-md px-3 py-1.5 text-left text-[15px] ${i === sel ? 'bg-night-3 text-gold-2' : 'text-parch-2 hover:bg-night-3'}`}>
            <TypeIcon type={it.type} size={15} /> {it.title}
          </button>
        ))}
      </div>
    )
  },
)

function mentionExtension(worldId: string, selfId: string) {
  return Mention.configure({
    HTMLAttributes: { class: 'mention' },
    renderText: ({ node }) => node.attrs.label ?? '',
    renderHTML: ({ options, node }) => ['a', { ...options.HTMLAttributes, 'data-entry': node.attrs.id }, `${node.attrs.label ?? ''}`],
    suggestion: {
      char: '@',
      items: async ({ query }) => {
        const q = query.toLowerCase()
        const all = await db.entries.where('worldId').equals(worldId).toArray()
        return all.filter(e => e.id !== selfId && e.title.toLowerCase().includes(q)).slice(0, 8)
          .map(e => ({ id: e.id, title: e.title, type: e.type }))
      },
      render: () => {
        let comp: ReactRenderer<{ onKeyDown: (p: SuggestionKeyDownProps) => boolean }, SuggestionProps<Item>> | null = null
        let el: HTMLDivElement | null = null
        const place = (p: SuggestionProps<Item>) => {
          const r = p.clientRect?.()
          if (!r || !el) return
          el.style.left = `${r.left}px`
          el.style.top = `${r.bottom + 6}px`
        }
        return {
          onStart: p => {
            comp = new ReactRenderer(MentionList, { props: p, editor: p.editor })
            el = document.createElement('div')
            el.style.position = 'fixed'
            el.style.zIndex = '50'
            el.appendChild(comp.element)
            document.body.appendChild(el)
            place(p)
          },
          onUpdate: p => { comp?.updateProps(p); place(p) },
          onKeyDown: p => {
            if (p.event.key === 'Escape') { el?.remove(); return true }
            return comp?.ref?.onKeyDown(p) ?? false
          },
          onExit: () => { el?.remove(); comp?.destroy() },
        }
      },
    },
  })
}

export function collectMentions(doc: JSONContent | null): string[] {
  const out = new Set<string>()
  const walk = (n: JSONContent) => {
    if (n.type === 'mention' && n.attrs?.id) out.add(n.attrs.id)
    n.content?.forEach(walk)
  }
  if (doc) walk(doc)
  return [...out]
}

export function Editor({ worldId, entryId, content, onChange }: {
  worldId: string
  entryId: string
  content: JSONContent | null
  onChange: (c: JSONContent) => void
}) {
  const navigate = useNavigate()
  const cb = useRef(onChange)
  cb.current = onChange
  const editor = useEditor({
    extensions: [
      ...baseExtensions,
      Placeholder.configure({ placeholder: 'Escribe aquí. Usa @ para enlazar otra entrada del mundo.' }),
      mentionExtension(worldId, entryId),
    ],
    content: content ?? '',
    editorProps: {
      attributes: { class: 'prose-epic', 'aria-label': 'Texto de la entrada' },
      handleClickOn: (_v, _p, node) => {
        if (node.type.name === 'mention') { navigate(`/w/${worldId}/e/${node.attrs.id}`); return true }
        return false
      },
    },
    onUpdate: ({ editor }) => cb.current(editor.getJSON()),
  }, [entryId])

  const imgRef = useRef<HTMLInputElement>(null)
  if (!editor) return null
  const btn = (active: boolean, onClick: () => void, icon: React.ReactNode, title: string) => (
    <button title={title} aria-label={title} aria-pressed={active} onMouseDown={e => { e.preventDefault(); onClick() }}
      className={`rounded p-1.5 transition-colors ${active ? 'bg-gold/15 text-gold-2' : 'text-mute hover:bg-night-3 hover:text-parch'}`}>{icon}</button>
  )
  const c = () => editor.chain().focus()
  return (
    <div>
      <div role="toolbar" aria-label="Formato" className="sticky top-0 z-10 mb-6 flex gap-0.5 overflow-x-auto rounded-lg [scrollbar-width:none] sm:flex-wrap sm:overflow-visible [&>*]:shrink-0 border border-bronze bg-night-2/95 p-1 backdrop-blur">
        {btn(editor.isActive('heading', { level: 1 }), () => c().toggleHeading({ level: 1 }).run(), <Heading1 size={16} />, 'Título')}
        {btn(editor.isActive('heading', { level: 2 }), () => c().toggleHeading({ level: 2 }).run(), <Heading2 size={16} />, 'Subtítulo')}
        {btn(editor.isActive('bold'), () => c().toggleBold().run(), <Bold size={16} />, 'Negrita')}
        {btn(editor.isActive('italic'), () => c().toggleItalic().run(), <Italic size={16} />, 'Cursiva')}
        {btn(editor.isActive('strike'), () => c().toggleStrike().run(), <Strikethrough size={16} />, 'Tachado')}
        {btn(editor.isActive('bulletList'), () => c().toggleBulletList().run(), <List size={16} />, 'Lista')}
        {btn(editor.isActive('orderedList'), () => c().toggleOrderedList().run(), <ListOrdered size={16} />, 'Lista numerada')}
        {btn(editor.isActive('blockquote'), () => c().toggleBlockquote().run(), <Quote size={16} />, 'Cita')}
        {btn(false, () => c().setHorizontalRule().run(), <Minus size={16} />, 'Separador')}
        <span className="mx-1 w-px self-stretch bg-bronze" aria-hidden />
        {btn(editor.isActive('secret'), () => c().toggleSecret().run(), <EyeOff size={16} />, 'Secreto del máster (no sale en la versión para jugadores)')}
        <span className="mx-1 w-px self-stretch bg-bronze" aria-hidden />
        {btn(editor.isActive('underline'), () => c().toggleUnderline().run(), <UnderlineIcon size={16} />, 'Subrayado')}
        {btn(editor.isActive('highlight'), () => c().toggleHighlight().run(), <Highlighter size={16} />, 'Resaltar')}
        {btn(editor.isActive('link'), () => {
          if (editor.isActive('link')) { c().unsetLink().run(); return }
          const url = prompt('Dirección del enlace (https://…)')
          if (url?.trim()) c().extendMarkRange('link').setLink({ href: /^[a-z]+:/i.test(url) ? url.trim() : `https://${url.trim()}` }).run()
        }, <Link2 size={16} />, 'Enlace web')}
        {btn(editor.isActive({ textAlign: 'center' }), () => c().setTextAlign(editor.isActive({ textAlign: 'center' }) ? 'left' : 'center').run(),
          editor.isActive({ textAlign: 'center' }) ? <AlignLeft size={16} /> : <AlignCenter size={16} />, 'Centrar')}
        {btn(false, () => imgRef.current?.click(), <ImagePlus size={16} />, 'Insertar imagen')}
        {btn(editor.isActive('table'), () => c().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(), <TableIcon size={16} />, 'Insertar tabla')}
        {editor.isActive('table') && (
          <span className="flex flex-wrap items-center gap-0.5 border-l border-bronze pl-1 text-[13px]">
            {([['+ fila', () => c().addRowAfter().run()], ['+ columna', () => c().addColumnAfter().run()],
              ['− fila', () => c().deleteRow().run()], ['− columna', () => c().deleteColumn().run()], ['Quitar tabla', () => c().deleteTable().run()]] as const)
              .map(([l, f]) => <button key={l} onMouseDown={e => { e.preventDefault(); f() }} className="rounded px-1.5 py-1 text-mute hover:bg-night-3 hover:text-parch">{l}</button>)}
          </span>
        )}
        <input ref={imgRef} type="file" accept="image/*" hidden onChange={async e => {
          const f = e.target.files?.[0]
          if (f) c().setImage({ src: await fileToDataURL(f, 1600), alt: f.name.replace(/\.[^.]+$/, '') }).run()
          e.target.value = ''
        }} />
      </div>
      <EditorContent editor={editor} />
    </div>
  )
}
