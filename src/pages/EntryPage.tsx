import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ImagePlus, Plus, Trash2, X } from 'lucide-react'
import type { JSONContent } from '@tiptap/react'
import { db, deleteEntry, TYPE_META, updateEntry } from '../db'
import type { Entry, EntryType, InfoField } from '../types'
import { Editor, collectMentions } from '../components/Editor'
import { TypeIcon } from '../components/TypeIcon'
import { fileToDataURL, timeAgo } from '../util'

const DEFAULT_FIELDS: Record<EntryType, string[]> = {
  character: ['Raza', 'Edad', 'Afiliación', 'Ubicación'],
  place: ['Tipo', 'Región', 'Población', 'Gobernante'],
  thing: ['Tipo', 'Origen', 'Propietario'],
  group: ['Tipo', 'Líder', 'Sede', 'Fundación'],
  event: ['Fecha', 'Lugar', 'Resultado'],
  lore: ['Categoría'],
}

export function EntryPage() {
  const { worldId = '', entryId = '' } = useParams()
  const entry = useLiveQuery(() => db.entries.get(entryId), [entryId])
  if (entry === undefined) return null
  if (entry === null || entry.worldId !== worldId) return <div className="p-10 text-ink-500">Esta entrada no existe.</div>
  return <EntryView key={entry.id} entry={entry} />
}

function EntryView({ entry }: { entry: Entry }) {
  const navigate = useNavigate()
  const backlinks = useLiveQuery(() => db.entries.where('links').equals(entry.id).toArray(), [entry.id]) ?? []
  const folders = useLiveQuery(() => db.folders.where('worldId').equals(entry.worldId).toArray(), [entry.worldId]) ?? []
  const [saving, setSaving] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  const fileRef = useRef<HTMLInputElement>(null)
  const [tagDraft, setTagDraft] = useState('')
  // Estado local para los textos: evita saltos de cursor al escribir rápido
  const [title, setTitle] = useState(entry.title)
  const [summary, setSummary] = useState(entry.summary)

  const patch = (p: Partial<Entry>) => updateEntry(entry.id, p)
  // Guardado del cuerpo con debounce para no escribir en cada pulsación
  const onContent = (c: JSONContent) => {
    setSaving(true)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(async () => {
      await patch({ content: c, links: collectMentions(c) })
      setSaving(false)
    }, 400)
  }
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const setField = (i: number, f: Partial<InfoField>) =>
    patch({ infobox: entry.infobox.map((x, j) => (j === i ? { ...x, ...f } : x)) })

  return (
    <div className="mx-auto flex max-w-6xl gap-8 px-8 py-10">
      <article className="min-w-0 flex-1">
        <div className="mb-2 flex items-center gap-2 text-xs text-ink-500">
          <select value={entry.type} onChange={e => patch({ type: e.target.value as EntryType })}
            className="rounded border border-ink-800 bg-ink-900 px-2 py-1 text-xs" style={{ color: TYPE_META[entry.type].color }}>
            {(Object.keys(TYPE_META) as EntryType[]).map(t => <option key={t} value={t}>{TYPE_META[t].label}</option>)}
          </select>
          <select value={entry.folderId ?? ''} onChange={e => patch({ folderId: e.target.value || null })}
            className="rounded border border-ink-800 bg-ink-900 px-2 py-1 text-xs text-ink-300">
            <option value="">Sin carpeta</option>
            {folders.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select>
          <span className="ml-auto">{saving ? 'Guardando…' : `Guardado · ${timeAgo(entry.updatedAt)}`}</span>
          <button title="Borrar entrada" onClick={async () => {
            if (confirm(`¿Borrar "${entry.title}"?`)) { await deleteEntry(entry.id); navigate(`/w/${entry.worldId}`) }
          }} className="rounded p-1 hover:bg-red-500/15 hover:text-red-400"><Trash2 size={14} /></button>
        </div>
        <input value={title} onChange={e => { setTitle(e.target.value); patch({ title: e.target.value }) }} placeholder="Sin título"
          className="mb-2 w-full bg-transparent font-serif text-4xl font-bold outline-none placeholder:text-ink-700" />
        <input value={summary} onChange={e => { setSummary(e.target.value); patch({ summary: e.target.value }) }} placeholder="Resumen en una línea…"
          className="mb-4 w-full bg-transparent text-lg text-ink-300 outline-none placeholder:text-ink-700" />
        <div className="mb-6 flex flex-wrap items-center gap-1.5">
          {entry.tags.map(t => (
            <span key={t} className="flex items-center gap-1 rounded bg-ink-850 px-2 py-0.5 text-xs text-ink-300">
              <Link to={`/w/${entry.worldId}/explore?tag=${encodeURIComponent(t)}`}>#{t}</Link>
              <button onClick={() => patch({ tags: entry.tags.filter(x => x !== t) })}><X size={11} /></button>
            </span>
          ))}
          <input value={tagDraft} onChange={e => setTagDraft(e.target.value)} placeholder="+ etiqueta"
            onKeyDown={e => {
              const v = tagDraft.trim().replace(/^#/, '')
              if (e.key === 'Enter' && v) { if (!entry.tags.includes(v)) patch({ tags: [...entry.tags, v] }); setTagDraft('') }
            }}
            className="w-24 bg-transparent text-xs outline-none placeholder:text-ink-500" />
        </div>
        <Editor worldId={entry.worldId} entryId={entry.id} content={entry.content} onChange={onContent} />
      </article>

      <aside className="w-72 shrink-0 space-y-6">
        <div className="overflow-hidden rounded-xl border border-ink-800 bg-ink-900">
          <div className="border-b border-ink-800 px-4 py-2 text-center font-serif font-semibold">{title || 'Sin título'}</div>
          <div className="group relative flex aspect-square items-center justify-center bg-ink-850">
            {entry.image
              ? <img src={entry.image} alt="" className="h-full w-full object-cover" />
              : <TypeIcon type={entry.type} size={48} className="opacity-30" />}
            <div className="absolute inset-0 flex items-center justify-center gap-2 bg-black/50 opacity-0 transition group-hover:opacity-100">
              <button onClick={() => fileRef.current?.click()} className="flex items-center gap-1 rounded-lg bg-ink-900 px-3 py-1.5 text-xs"><ImagePlus size={14} /> {entry.image ? 'Cambiar' : 'Añadir imagen'}</button>
              {entry.image && <button onClick={() => patch({ image: null })} className="rounded-lg bg-ink-900 p-1.5"><Trash2 size={14} /></button>}
            </div>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={async e => {
              const f = e.target.files?.[0]
              if (f) patch({ image: await fileToDataURL(f) })
              e.target.value = ''
            }} />
          </div>
          <div className="divide-y divide-ink-800">
            {entry.infobox.map((f, i) => (
              <div key={i} className="group flex items-center gap-2 px-3 py-1.5 text-sm">
                <input value={f.key} onChange={e => setField(i, { key: e.target.value })} placeholder="Campo"
                  className="w-24 shrink-0 bg-transparent font-medium text-ink-300 outline-none" />
                <input value={f.value} onChange={e => setField(i, { value: e.target.value })} placeholder="—"
                  className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-ink-700" />
                <button onClick={() => patch({ infobox: entry.infobox.filter((_, j) => j !== i) })}
                  className="opacity-0 group-hover:opacity-100"><X size={12} className="text-ink-500" /></button>
              </div>
            ))}
          </div>
          <div className="flex gap-2 p-2">
            <button onClick={() => patch({ infobox: [...entry.infobox, { key: '', value: '' }] })}
              className="flex flex-1 items-center justify-center gap-1 rounded-lg py-1.5 text-xs text-ink-500 hover:bg-ink-850 hover:text-ink-300"><Plus size={12} /> Campo</button>
            {entry.infobox.length === 0 && (
              <button onClick={() => patch({ infobox: DEFAULT_FIELDS[entry.type].map(key => ({ key, value: '' })) })}
                className="flex-1 rounded-lg py-1.5 text-xs text-ink-500 hover:bg-ink-850 hover:text-ink-300">Plantilla</button>
            )}
          </div>
        </div>

        <div>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-500">Mencionado en</h3>
          {backlinks.length === 0
            ? <p className="text-xs text-ink-500">Nadie enlaza aquí todavía. Escribe @{entry.title} en otra entrada.</p>
            : <div className="space-y-0.5">{backlinks.map(b => (
                <Link key={b.id} to={`/w/${b.worldId}/e/${b.id}`} className="flex items-center gap-2 rounded px-2 py-1 text-sm text-ink-300 hover:bg-ink-850">
                  <TypeIcon type={b.type} size={14} /> {b.title}
                </Link>
              ))}</div>}
        </div>
      </aside>
    </div>
  )
}
