import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { BookmarkPlus, History, Star, EyeOff, GitFork, ImagePlus, Network, Plus, Swords, Trash2, X } from 'lucide-react'
import { nanoid } from 'nanoid'
import type { JSONContent } from '@tiptap/react'
import { db, deleteEntry, TYPE_META, TYPES, updateEntry } from '../db'
import type { Entry, EntryType, InfoField } from '../types'
import { Editor, collectMentions } from '../components/Editor'
import { TypeIcon } from '../components/TypeIcon'
import { Cover } from '../components/Cover'
import { MapPanel, mergeLinks } from '../components/MapPanel'
import { fileToDataURL, timeAgo } from '../util'
import { DEFAULT_FIELDS, EMPTY_STATBLOCK } from '../templates'
import { calendarOf } from '../calendar'
import { DateInput } from '../components/DateInput'
import { RelationsPanel } from '../components/RelationsPanel'
import { StatBlockCard } from '../components/StatBlockCard'
import { HistoryPanel } from '../components/HistoryPanel'
import { RELATION_KINDS, type RelationKind } from '../relations'

export function EntryPage() {
  const { worldId = '', entryId = '' } = useParams()
  const entry = useLiveQuery(() => db.entries.get(entryId), [entryId])
  if (entry === undefined) return null
  if (entry === null || entry.worldId !== worldId) return (
    <div className="mx-auto mt-16 max-w-md px-6 text-center">
      <p className="mb-4 text-[18px] text-parch-2">Esta entrada no existe o se ha borrado.</p>
      <Link to={`/w/${worldId}`} className="btn btn-gold">Ir a la portada</Link>
    </div>
  )
  return <EntryView key={entry.id} entry={entry} />
}

function EntryView({ entry }: { entry: Entry }) {
  const navigate = useNavigate()
  const backlinks = useLiveQuery(() => db.entries.where('links').equals(entry.id).toArray(), [entry.id]) ?? []
  const folders = useLiveQuery(() => db.folders.where('worldId').equals(entry.worldId).toArray(), [entry.worldId]) ?? []
  const world = useLiveQuery(() => db.worlds.get(entry.worldId), [entry.worldId])
  const all = useLiveQuery(() => db.entries.where('worldId').equals(entry.worldId).toArray(), [entry.worldId]) ?? []
  const cal = calendarOf(world)
  const hasFamily = entry.type === 'character' && all.some(e => (e.relations ?? []).some(r =>
    RELATION_KINDS[r.kind as RelationKind]?.family && (e.id === entry.id || r.target === entry.id)))
  const saveTemplate = async () => {
    const name = prompt('Nombre de la plantilla', `${TYPE_META[entry.type].label}: ${entry.title}`)
    if (!name?.trim() || !world) return
    const t = { id: nanoid(8), name: name.trim(), type: entry.type, fields: entry.infobox.map(f => f.key).filter(Boolean),
      content: entry.content, statblock: !!entry.statblock }
    await db.worlds.update(world.id, { templates: [...(world.templates ?? []), t] })
    alert(`Plantilla "${t.name}" guardada. Aparecerá al crear una entrada nueva.`)
  }
  const [saving, setSaving] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  const fileRef = useRef<HTMLInputElement>(null)
  const [tagDraft, setTagDraft] = useState('')
  // Estado local para los textos: evita saltos de cursor al escribir rápido
  const [title, setTitle] = useState(entry.title)
  const [summary, setSummary] = useState(entry.summary)
  const [history, setHistory] = useState(false)
  const [rev, setRev] = useState(0) // fuerza a recrear el editor tras restaurar una versión
  const meta = TYPE_META[entry.type]

  const patch = (p: Partial<Entry>) => updateEntry(entry.id, p)
  // Guardado del cuerpo con debounce para no escribir en cada pulsación
  const onContent = (c: JSONContent) => {
    setSaving(true)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(async () => {
      await patch({ content: c, links: mergeLinks(collectMentions(c), entry.pins) })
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
  const sel = 'cursor-pointer rounded bg-transparent py-0.5 text-[14px] text-mute outline-none hover:text-parch'

  return (
    <div>
      <Cover image={entry.image} onChange={image => patch({ image })} height={entry.image ? 'h-[clamp(240px,40vh,440px)]' : 'h-[170px]'}>
        <div className="mx-auto max-w-[1180px] px-6 pb-6 sm:px-10">
          <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1">
            <label className="flex items-center gap-1.5 text-gold">
              <TypeIcon type={entry.type} size={15} />
              <span className="sr-only">Tipo</span>
              <select value={entry.type} onChange={e => patch({ type: e.target.value as EntryType })} className={`${sel} text-gold-2`}>
                {TYPES.map(t => <option key={t} value={t}>{TYPE_META[t].label}</option>)}
              </select>
            </label>
            <label className="flex items-center gap-1.5">
              <span className="text-[14px] text-dim">en</span>
              <select value={entry.folderId ?? ''} onChange={e => patch({ folderId: e.target.value || null })} className={`${sel} max-w-[12rem]`}>
                <option value="">ninguna carpeta</option>
                {folders.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
            </label>
          </div>
          <textarea aria-label="Título" value={title} placeholder="Sin título" rows={1}
            onKeyDown={e => { if (e.key === 'Enter') e.preventDefault() }}
            onChange={e => { const v = e.target.value.replace(/\n/g, ' '); setTitle(v); patch({ title: v }) }}
            className="autosize display w-full bg-transparent text-[clamp(2.25rem,5vw,4rem)] leading-[1.03] text-parch outline-none [text-shadow:0_2px_24px_rgb(0_0_0/0.6)]" />
        </div>
      </Cover>

      <div className="mx-auto max-w-[1180px] px-6 pb-20 sm:px-10">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <textarea aria-label="Resumen" value={summary} rows={1}
            onKeyDown={e => { if (e.key === 'Enter') e.preventDefault() }}
            placeholder="Una línea que lo resuma: quién es o qué es, de un vistazo"
            onChange={e => { const v = e.target.value.replace(/\n/g, ' '); setSummary(v); patch({ summary: v }) }}
            className="autosize min-w-0 flex-1 basis-[28rem] bg-transparent font-display text-[1.3rem] italic text-parch-2 outline-none" />
          <button onClick={() => patch({ pinned: !entry.pinned })} aria-pressed={!!entry.pinned} title={entry.pinned ? 'Quitar de favoritos' : 'Fijar en la barra lateral'}
            aria-label="Favorita" className="btn px-2 py-1"><Star size={15} aria-hidden className={entry.pinned ? 'fill-gold text-gold' : ''} /></button>
          <button onClick={() => patch({ secret: !entry.secret })} aria-pressed={!!entry.secret}
            title="Una entrada secreta no sale en la versión para jugadores"
            className="btn px-2.5 py-1 text-[14px]"><EyeOff size={14} aria-hidden /> Secreta</button>
          <button onClick={() => setHistory(true)} title="Versiones anteriores" className="btn btn-ghost px-2.5 py-1 text-[14px]"><History size={14} aria-hidden /> Historial</button>
          <button onClick={saveTemplate} title="Guardar sus campos y su estructura como plantilla" className="btn btn-ghost px-2.5 py-1 text-[14px]"><BookmarkPlus size={14} aria-hidden /> Plantilla</button>
          <span className="text-[13px] text-dim" aria-live="polite">{saving ? 'Guardando…' : `Guardado ${timeAgo(entry.updatedAt)}`}</span>
          <button onClick={async () => {
            if (confirm(`¿Mover "${entry.title}" a la papelera? Puedes restaurarla desde allí.`)) { await deleteEntry(entry.id); navigate(`/w/${entry.worldId}`) }
          }} className="btn btn-danger px-2.5 py-1 text-[14px]"><Trash2 size={14} aria-hidden /> Borrar</button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {entry.tags.map(t => (
            <span key={t} className="flex items-center gap-1 rounded-full border border-bronze-2 px-2.5 py-0.5 text-[14px] text-mute">
              <Link to={`/w/${entry.worldId}/explore?tag=${encodeURIComponent(t)}`} className="hover:text-gold-2">#{t}</Link>
              <button aria-label={`Quitar etiqueta ${t}`} onClick={() => patch({ tags: entry.tags.filter(x => x !== t) })} className="hover:text-parch"><X size={12} /></button>
            </span>
          ))}
          <input aria-label="Añadir etiqueta" value={tagDraft} onChange={e => setTagDraft(e.target.value)} placeholder="+ etiqueta"
            onKeyDown={e => { if (e.key === 'Enter') addTag() }} onBlur={addTag}
            className="w-28 bg-transparent px-1 py-0.5 text-[14px] outline-none" />
        </div>
        <div className="mt-5 gilt-rule" />

        <div className="mt-8 flex flex-col gap-10 xl:flex-row">
          <article className="min-w-0 flex-1">
            {entry.type === 'map' && <MapPanel entry={entry} mentions={collectMentions(entry.content)} />}
            {entry.statblock && <StatBlockCard sb={entry.statblock} name={title} onChange={statblock => patch({ statblock })} onRemove={() => patch({ statblock: null })} />}
            <Editor key={rev} worldId={entry.worldId} entryId={entry.id} content={entry.content} onChange={onContent} />
          </article>

          <aside className="w-full shrink-0 space-y-8 xl:w-[310px]">
            <section aria-label="Ficha" className="rounded-lg border border-gold-deep/70 bg-night-2 p-1 shadow-[0_12px_32px_-14px_rgb(0_0_0/0.7)]">
              <div className="rounded-md border border-bronze">
                <div className="group relative aspect-[4/5] overflow-hidden rounded-t-md bg-night-3">
                  {entry.image
                    ? <img src={entry.image} alt={`Retrato de ${entry.title}`} className="h-full w-full object-cover" />
                    : (
                      <button onClick={() => fileRef.current?.click()} className="flex h-full w-full flex-col items-center justify-center gap-3 bg-[radial-gradient(circle_at_50%_35%,#2a2218,#18150f)] text-gold/60 hover:text-gold">
                        <TypeIcon type={entry.type} size={44} />
                        <span className="flex items-center gap-1.5 text-[15px]"><ImagePlus size={15} aria-hidden /> Añadir imagen</span>
                      </button>
                    )}
                  {entry.image && (
                    <button onClick={() => fileRef.current?.click()} className="btn absolute bottom-2 right-2 bg-night/80 px-2.5 py-1 text-[14px] opacity-0 backdrop-blur-sm group-hover:opacity-100 focus-visible:opacity-100">
                      <ImagePlus size={14} aria-hidden /> Cambiar
                    </button>
                  )}
                  <input ref={fileRef} type="file" accept="image/*" hidden onChange={async e => {
                    const f = e.target.files?.[0]
                    if (f) patch({ image: await fileToDataURL(f, 1800) })
                    e.target.value = ''
                  }} />
                </div>
                <h2 className="display border-y border-bronze px-4 py-2.5 text-center text-[1.3rem] text-gold-2">{title || 'Sin título'}</h2>
                {entry.infobox.length > 0 && (
                  <dl className="px-1 py-1">
                    {entry.infobox.map((f, i) => (
                      <div key={i} className="group grid grid-cols-[6.5rem_1fr_auto] items-center gap-2 border-b border-bronze/60 px-3 py-2 last:border-0">
                        <dt><input aria-label="Nombre del campo" value={f.key} onChange={e => setField(i, { key: e.target.value })} placeholder="Campo"
                          className="w-full bg-transparent text-[14px] font-medium text-mute outline-none" /></dt>
                        <dd><input aria-label={f.key || 'Valor'} value={f.value} onChange={e => setField(i, { value: e.target.value })} placeholder="—"
                          className="w-full bg-transparent text-[15px] text-parch outline-none" /></dd>
                        <button aria-label={`Quitar campo ${f.key}`} onClick={() => patch({ infobox: entry.infobox.filter((_, j) => j !== i) })}
                          className="text-dim opacity-0 hover:text-blood group-hover:opacity-100 focus-visible:opacity-100"><X size={13} /></button>
                      </div>
                    ))}
                  </dl>
                )}
                <div className="flex gap-1.5 border-t border-bronze p-2">
                  <button onClick={() => patch({ infobox: [...entry.infobox, { key: '', value: '' }] })} className="btn btn-ghost flex-1 py-1 text-[14px]"><Plus size={14} aria-hidden /> Campo</button>
                  {entry.infobox.length === 0 && (
                    <button onClick={() => patch({ infobox: DEFAULT_FIELDS[entry.type].map(key => ({ key, value: '' })) })}
                      className="btn btn-ghost flex-1 py-1 text-[14px]">Campos de {meta.label.toLowerCase()}</button>
                  )}
                  {!entry.statblock && (entry.type === 'character' || entry.type === 'group') && (
                    <button onClick={() => patch({ statblock: { ...EMPTY_STATBLOCK } })} title="Añadir bloque de estadísticas de 5e"
                      className="btn btn-ghost flex-1 py-1 text-[14px]"><Swords size={14} aria-hidden /> Estadísticas</button>
                  )}
                </div>
              </div>
            </section>

            <section aria-labelledby="when">
              <div className="flex items-baseline justify-between">
                <h2 id="when" className="display text-[1.3rem] text-parch">Cronología</h2>
                <Link to={`/w/${entry.worldId}/timeline`} className="text-[14px] text-gold-2 hover:text-gold">Ver línea temporal</Link>
              </div>
              <div className="mt-2 gilt-rule opacity-60" />
              <div className="mt-3 space-y-3">
                <DateInput label={entry.type === 'character' ? 'Nacimiento' : entry.type === 'session' ? 'Fecha en el mundo' : 'Fecha'}
                  value={entry.date} cal={cal} onChange={date => patch(date ? { date } : { date: null, endDate: null })} />
                {entry.date && <DateInput label={entry.type === 'character' ? 'Muerte' : 'Hasta (opcional)'}
                  value={entry.endDate} cal={cal} onChange={endDate => patch({ endDate })} />}
              </div>
            </section>

            <RelationsPanel entry={entry} all={all} />
            <div className="flex flex-wrap gap-2">
              <Link to={`/w/${entry.worldId}/graph?focus=${entry.id}`} className="btn flex-1"><Network size={15} aria-hidden /> Ver en el grafo</Link>
              {hasFamily && <Link to={`/w/${entry.worldId}/family/${entry.id}`} className="btn flex-1"><GitFork size={15} aria-hidden /> Árbol</Link>}
            </div>

            <section aria-labelledby="xref">
              <h2 id="xref" className="display text-[1.3rem] text-parch">Mencionado en</h2>
              <div className="mt-2 gilt-rule opacity-60" />
              {backlinks.length === 0
                ? <p className="mt-3 text-[15px] italic text-dim">Ninguna entrada enlaza aquí. Escribe @{title || 'su nombre'} en otra para conectarlas.</p>
                : <ul className="mt-2">
                    {backlinks.map(b => (
                      <li key={b.id}>
                        <Link to={`/w/${b.worldId}/e/${b.id}`} className="flex items-center gap-2.5 rounded-md px-2 py-2 text-[15px] text-parch-2 hover:bg-night-2 hover:text-gold-2">
                          <TypeIcon type={b.type} size={15} className="text-gold/70" />
                          <span className="truncate">{b.title}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>}
            </section>
          </aside>
        </div>
      </div>
      {history && <HistoryPanel entryId={entry.id} onClose={() => setHistory(false)} onRestore={async v => {
        window.clearTimeout(timer.current)
        await updateEntry(entry.id, { title: v.title, summary: v.summary, content: v.content, infobox: v.infobox, links: mergeLinks(collectMentions(v.content), entry.pins) })
        setTitle(v.title); setSummary(v.summary); setRev(r => r + 1); setHistory(false)
      }} />}
    </div>
  )
}
