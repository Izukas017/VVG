import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ImagePlus, Plus, Trash2, X } from 'lucide-react'
import type { JSONContent } from '@tiptap/react'
import { callNumber, db, deleteEntry, TYPE_META, TYPES, updateEntry } from '../db'
import type { Entry, EntryType, InfoField } from '../types'
import { Editor, collectMentions } from '../components/Editor'
import { TypeIcon, TypeMark } from '../components/TypeIcon'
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
  if (entry === null || entry.worldId !== worldId) return (
    <div className="leaf mx-auto max-w-xl p-8 text-center">
      <p className="mb-4 font-serif text-[18px]">Esta entrada no existe o se ha borrado.</p>
      <Link to={`/w/${worldId}`} className="btn btn-primary">Ir al índice</Link>
    </div>
  )
  return <EntryView key={entry.id} entry={entry} />
}

function EntryView({ entry }: { entry: Entry }) {
  const navigate = useNavigate()
  const backlinks = useLiveQuery(() => db.entries.where('links').equals(entry.id).toArray(), [entry.id]) ?? []
  const all = useLiveQuery(() => db.entries.where('worldId').equals(entry.worldId).toArray(), [entry.worldId]) ?? []
  const folders = useLiveQuery(() => db.folders.where('worldId').equals(entry.worldId).toArray(), [entry.worldId]) ?? []
  const [saving, setSaving] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  const fileRef = useRef<HTMLInputElement>(null)
  const [tagDraft, setTagDraft] = useState('')
  // Estado local para los textos: evita saltos de cursor al escribir rápido
  const [title, setTitle] = useState(entry.title)
  const [summary, setSummary] = useState(entry.summary)
  const meta = TYPE_META[entry.type]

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
  const addTag = () => {
    const v = tagDraft.trim().replace(/^#/, '')
    if (v && !entry.tags.includes(v)) patch({ tags: [...entry.tags, v] })
    setTagDraft('')
  }

  return (
    <div className="leaf leaf-holes mx-auto max-w-[1180px] px-6 pb-14 pt-6 sm:pl-14 sm:pr-10">
      {/* Cabecera de la hoja: código, división, carpeta, estado */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-ink pb-3">
        <span className="font-mono text-[13px] font-medium">{callNumber(entry, all)}</span>
        <label className="flex items-center gap-2">
          <TypeMark type={entry.type} size={12} />
          <span className="sr-only">Tipo</span>
          <select value={entry.type} onChange={e => patch({ type: e.target.value as EntryType })}
            className="label cursor-pointer bg-transparent py-1 text-ink outline-none">
            {TYPES.map(t => <option key={t} value={t}>{TYPE_META[t].label}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-1">
          <span className="label text-ink-2">Carpeta</span>
          <select value={entry.folderId ?? ''} onChange={e => patch({ folderId: e.target.value || null })}
            className="label max-w-[12rem] cursor-pointer bg-transparent py-1 text-ink outline-none">
            <option value="">Ninguna</option>
            {folders.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select>
        </label>
        <span className="label ml-auto text-ink-2" aria-live="polite">{saving ? 'Guardando…' : `Guardado ${timeAgo(entry.updatedAt)}`}</span>
        <button onClick={async () => {
          if (confirm(`¿Borrar "${entry.title}"? Los enlaces que apuntan aquí quedarán rotos.`)) { await deleteEntry(entry.id); navigate(`/w/${entry.worldId}`) }
        }} className="btn btn-danger px-2 py-1"><Trash2 size={13} aria-hidden /> Borrar</button>
      </div>

      <div className="mt-6 flex flex-col gap-10 xl:flex-row">
        <article className="min-w-0 flex-1">
          <textarea aria-label="Título" value={title} placeholder="Sin título" rows={1}
            onKeyDown={e => { if (e.key === 'Enter') e.preventDefault() }}
            onChange={e => { const v = e.target.value.replace(/\n/g, ' '); setTitle(v); patch({ title: v }) }}
            className="autosize cond w-full bg-transparent text-[clamp(2.25rem,5vw,4rem)] font-bold uppercase leading-[0.95] tracking-[-0.005em] outline-none placeholder:text-ink-3" />
          <textarea aria-label="Resumen" value={summary} rows={1}
            onKeyDown={e => { if (e.key === 'Enter') e.preventDefault() }} placeholder="Una línea que lo resuma: quién es o qué es, de un vistazo"
            onChange={e => { const v = e.target.value.replace(/\n/g, ' '); setSummary(v); patch({ summary: v }) }}
            className="autosize mt-2 w-full bg-transparent font-serif text-[1.375rem] italic text-ink-2 outline-none" />
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {entry.tags.map(t => (
              <span key={t} className="label flex items-center gap-1 border border-ink px-1.5 py-0.5">
                <Link to={`/w/${entry.worldId}/explore?tag=${encodeURIComponent(t)}`}>#{t}</Link>
                <button aria-label={`Quitar etiqueta ${t}`} onClick={() => patch({ tags: entry.tags.filter(x => x !== t) })}><X size={11} /></button>
              </span>
            ))}
            <input aria-label="Añadir etiqueta" value={tagDraft} onChange={e => setTagDraft(e.target.value)} placeholder="+ etiqueta"
              onKeyDown={e => { if (e.key === 'Enter') addTag() }} onBlur={addTag}
              className="label w-28 bg-transparent py-0.5 outline-none" />
          </div>
          <div className="mt-6">
            <Editor worldId={entry.worldId} entryId={entry.id} content={entry.content} onChange={onContent} />
          </div>
        </article>

        <aside className="w-full shrink-0 space-y-8 xl:w-[300px]">
          <section aria-label="Ficha" className="border border-ink bg-leaf">
            <h2 className="cond border-b border-ink px-3 py-2 text-[18px] font-bold uppercase" style={{ background: meta.color, color: meta.onColor }}>
              {title || 'Sin título'}
            </h2>
            <div className="group relative flex aspect-[4/3] items-center justify-center border-b border-ink bg-leaf-2">
              {entry.image
                ? <img src={entry.image} alt={`Imagen de ${entry.title}`} className="h-full w-full object-cover" />
                : <TypeIcon type={entry.type} size={44} className="text-ink-3" />}
              <div className="absolute bottom-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100">
                <button onClick={() => fileRef.current?.click()} className="btn btn-primary px-2 py-1"><ImagePlus size={13} aria-hidden /> {entry.image ? 'Cambiar' : 'Imagen'}</button>
                {entry.image && <button aria-label="Quitar imagen" onClick={() => patch({ image: null })} className="btn bg-leaf px-2 py-1"><Trash2 size={13} /></button>}
              </div>
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={async e => {
                const f = e.target.files?.[0]
                if (f) patch({ image: await fileToDataURL(f) })
                e.target.value = ''
              }} />
            </div>
            {entry.infobox.length > 0 && (
              <dl>
                {entry.infobox.map((f, i) => (
                  <div key={i} className="group grid grid-cols-[6.5rem_1fr_auto] items-center gap-2 border-b border-ink/20 px-3 py-1.5">
                    <dt><input aria-label="Nombre del campo" value={f.key} onChange={e => setField(i, { key: e.target.value })} placeholder="Campo"
                      className="label w-full bg-transparent text-ink-2 outline-none" /></dt>
                    <dd><input aria-label={f.key || 'Valor'} value={f.value} onChange={e => setField(i, { value: e.target.value })} placeholder="—"
                      className="w-full bg-transparent text-[15px] outline-none" /></dd>
                    <button aria-label={`Quitar campo ${f.key}`} onClick={() => patch({ infobox: entry.infobox.filter((_, j) => j !== i) })}
                      className="text-ink-3 opacity-0 hover:text-vermilion group-hover:opacity-100 focus-visible:opacity-100"><X size={12} /></button>
                  </div>
                ))}
              </dl>
            )}
            <div className="flex gap-1 p-2">
              <button onClick={() => patch({ infobox: [...entry.infobox, { key: '', value: '' }] })} className="btn flex-1 px-2 py-1 text-[12px]"><Plus size={12} aria-hidden /> Campo</button>
              {entry.infobox.length === 0 && (
                <button onClick={() => patch({ infobox: DEFAULT_FIELDS[entry.type].map(key => ({ key, value: '' })) })}
                  className="btn flex-1 px-2 py-1 text-[12px]">Campos de {meta.label.toLowerCase()}</button>
              )}
            </div>
          </section>

          <section aria-labelledby="xref">
            <h2 id="xref" className="cond border-b border-ink pb-1 text-[18px] font-bold uppercase">Véase también</h2>
            {backlinks.length === 0
              ? <p className="mt-2 font-serif text-[16px] italic text-ink-2">Ninguna entrada enlaza aquí. Escribe <span className="not-italic">@{title || 'su nombre'}</span> en otra para crear la referencia.</p>
              : <ol className="mt-1">
                  {backlinks.map(b => (
                    <li key={b.id} className="border-b border-ink/20">
                      <Link to={`/w/${b.worldId}/e/${b.id}`} className="flex items-center gap-2 py-1.5 hover:bg-leaf-2">
                        <TypeMark type={b.type} />
                        <span className="flex-1 truncate text-[15px] font-medium">{b.title}</span>
                        <span className="font-mono text-[11px] text-ink-2">{callNumber(b, all)}</span>
                      </Link>
                    </li>
                  ))}
                </ol>}
          </section>
        </aside>
      </div>
    </div>
  )
}
