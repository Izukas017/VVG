import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ExternalLink, Loader2, Map as MapIcon, MapPin, Pencil, Plus, RefreshCw, Search, X } from 'lucide-react'
import { nanoid } from 'nanoid'
import { db, updateEntry } from '../db'
import type { Entry, MapPin as Pin } from '../types'
import { listGatoMaps, mapmakerUrl, renderGatoMap, type MapSummary } from '../maps'
import { TypeIcon } from './TypeIcon'
import { timeAgo } from '../util'

/** Enlaces de una entrada: menciones del texto + entradas con chincheta. */
export function mergeLinks(mentions: string[], pins: Pin[] | undefined) {
  return [...new Set([...mentions, ...(pins ?? []).map(p => p.entryId)])]
}

export function MapPanel({ entry, mentions }: { entry: Entry; mentions: string[] }) {
  const location = useLocation()
  const [maps, setMaps] = useState<MapSummary[] | null>(null)
  const [picking, setPicking] = useState(false)
  const [image, setImage] = useState<{ url: string; width: number; height: number } | null>(null)
  const [state, setState] = useState<'idle' | 'loading' | 'missing'>('idle')
  const [pinMode, setPinMode] = useState(false)
  const [draft, setDraft] = useState<{ x: number; y: number } | null>(null)
  const pins = entry.pins ?? []
  const all = useLiveQuery(() => db.entries.where('worldId').equals(entry.worldId).toArray(), [entry.worldId]) ?? []
  const byId = useMemo(() => new Map(all.map(e => [e.id, e])), [all])

  const refresh = () => listGatoMaps().then(setMaps)
  useEffect(() => { refresh() }, [])
  // Al volver de Gato MapMaker (otra pestaña o la misma), recarga la lista
  useEffect(() => {
    const onFocus = () => refresh()
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [])

  const summary = maps?.find(m => m.id === entry.mapId)
  useEffect(() => {
    if (!entry.mapId || !maps) return
    if (!summary) { setState('missing'); setImage(null); return }
    let alive = true
    setState('loading')
    renderGatoMap(summary.id, summary.updatedAt).then(r => {
      if (!alive) return
      setImage(r); setState(r ? 'idle' : 'missing')
    })
    return () => { alive = false }
  }, [entry.mapId, summary?.updatedAt, maps])

  const setPins = (next: Pin[]) => updateEntry(entry.id, { pins: next, links: mergeLinks(mentions, next) })
  const returnHash = location.pathname
  const editUrl = mapmakerUrl({ mapId: entry.mapId, returnHash })
  const newUrl = mapmakerUrl({ newMap: true, returnHash })

  if (!entry.mapId || picking) {
    return (
      <MapPicker maps={maps} current={entry.mapId} newUrl={newUrl}
        onPick={id => {
          // Si la entrada aún tiene el título por defecto, toma el nombre del mapa
          const name = maps?.find(m => m.id === id)?.name
          const rename = name && /^Nuevo mapa$|^Sin título$|^$/.test(entry.title.trim())
          updateEntry(entry.id, rename ? { mapId: id, title: name } : { mapId: id })
          setPicking(false)
        }}
        onCancel={entry.mapId ? () => setPicking(false) : undefined} onRefresh={refresh} />
    )
  }

  return (
    <section aria-label="Mapa" className="mb-8">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className="flex min-w-0 items-center gap-2 text-[15px] text-mute">
          <MapIcon size={16} className="text-gold" aria-hidden />
          <span className="truncate">{summary?.name ?? 'Mapa'}</span>
          {summary && <span className="text-dim">· {summary.width}×{summary.height} casillas · {timeAgo(summary.updatedAt)}</span>}
        </span>
        <div className="ml-auto flex flex-wrap gap-1.5">
          <button className="btn" aria-pressed={pinMode} onClick={() => { setPinMode(!pinMode); setDraft(null) }} disabled={!image}>
            <MapPin size={15} aria-hidden /> {pinMode ? 'Terminar chinchetas' : 'Poner chinchetas'}
          </button>
          <a className="btn btn-gold" href={editUrl}><Pencil size={15} aria-hidden /> Editar en Gato MapMaker</a>
          <button className="btn btn-ghost" onClick={() => setPicking(true)}>Cambiar mapa</button>
        </div>
      </div>
      {pinMode && <p className="mb-2 text-[15px] text-gold-2">Pulsa en el mapa para poner una chincheta y elige a qué entrada apunta. Pulsa una chincheta para quitarla.</p>}

      <div className="relative overflow-hidden rounded-lg border border-gold-deep/70 bg-night-2">
        {state === 'missing' && (
          <div className="px-6 py-14 text-center">
            <p className="mb-4 text-[17px] text-parch-2">Este mapa ya no está en la biblioteca de Gato MapMaker de este navegador.</p>
            <button className="btn" onClick={() => setPicking(true)}>Elegir otro mapa</button>
          </div>
        )}
        {state === 'loading' && !image && (
          <div className="relative">
            {summary?.thumb && <img src={summary.thumb} alt="" className="w-full opacity-40 blur-[2px]" />}
            <div className="absolute inset-0 grid place-items-center text-[15px] text-parch-2">
              <span className="flex items-center gap-2"><Loader2 size={18} className="animate-spin text-gold" /> Dibujando el mapa…</span>
            </div>
          </div>
        )}
        {image && (
          <div className={`relative ${pinMode ? 'cursor-crosshair' : ''}`}
            onClick={e => {
              if (!pinMode) return
              const r = e.currentTarget.getBoundingClientRect()
              setDraft({ x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height })
            }}>
            <img src={image.url} alt={`Mapa: ${summary?.name ?? ''}`} className="block w-full select-none" draggable={false} />
            {state === 'loading' && <Loader2 size={18} className="absolute right-3 top-3 animate-spin text-gold" aria-label="Actualizando" />}
            {pins.map(p => {
              const target = byId.get(p.entryId)
              return (
                <PinMark key={p.id} pin={p} target={target} editing={pinMode}
                  onRemove={() => setPins(pins.filter(x => x.id !== p.id))} />
              )
            })}
            {draft && (
              <PinChooser at={draft} entries={all.filter(e => e.id !== entry.id)}
                onChoose={id => { setPins([...pins, { id: nanoid(8), x: draft.x, y: draft.y, entryId: id }]); setDraft(null) }}
                onClose={() => setDraft(null)} />
            )}
          </div>
        )}
      </div>
    </section>
  )
}

function PinMark({ pin, target, editing, onRemove }: { pin: Pin; target?: Entry; editing: boolean; onRemove: () => void }) {
  const style = { left: `${pin.x * 100}%`, top: `${pin.y * 100}%` }
  const body = (
    <>
      <span className="grid h-8 w-8 place-items-center rounded-full border-2 border-gold bg-night/90 text-gold shadow-[0_4px_12px_rgb(0_0_0/0.6)] transition-transform group-hover:scale-110">
        {target ? <TypeIcon type={target.type} size={15} /> : <X size={14} />}
      </span>
      <span className="pointer-events-none absolute left-1/2 top-full mt-1 -translate-x-1/2 whitespace-nowrap rounded bg-night/90 px-2 py-0.5 text-[13px] text-parch opacity-0 shadow group-hover:opacity-100 group-focus-visible:opacity-100">
        {target?.title ?? 'Entrada borrada'}{editing && ' · quitar'}
      </span>
    </>
  )
  const cls = 'group absolute z-10 -translate-x-1/2 -translate-y-1/2'
  if (editing || !target) {
    return (
      <button style={style} className={cls} aria-label={`Quitar chincheta de ${target?.title ?? 'entrada borrada'}`}
        onClick={e => { e.stopPropagation(); onRemove() }}>{body}</button>
    )
  }
  return <Link to={`/w/${target.worldId}/e/${target.id}`} style={style} className={cls} aria-label={target.title}>{body}</Link>
}

function PinChooser({ at, entries, onChoose, onClose }: { at: { x: number; y: number }; entries: Entry[]; onChoose: (id: string) => void; onClose: () => void }) {
  const [q, setQ] = useState('')
  const ref = useRef<HTMLDivElement>(null)
  const list = entries.filter(e => e.title.toLowerCase().includes(q.toLowerCase())).slice(0, 8)
  // Se abre hacia el lado con más sitio
  const style: React.CSSProperties = {
    left: at.x > 0.6 ? undefined : `${at.x * 100}%`, right: at.x > 0.6 ? `${(1 - at.x) * 100}%` : undefined,
    top: at.y > 0.6 ? undefined : `${at.y * 100}%`, bottom: at.y > 0.6 ? `${(1 - at.y) * 100}%` : undefined,
  }
  return (
    <>
      <span className="pointer-events-none absolute z-10 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold ring-4 ring-gold/30" style={{ left: `${at.x * 100}%`, top: `${at.y * 100}%` }} />
      <div ref={ref} role="dialog" aria-label="Elegir entrada para la chincheta" onClick={e => e.stopPropagation()}
        className="panel absolute z-20 m-2 w-72 rounded-lg p-1.5" style={style}>
        <label className="flex items-center gap-2 border-b border-bronze px-2">
          <Search size={15} className="text-dim" aria-hidden />
          <input autoFocus value={q} onChange={e => setQ(e.target.value)} placeholder="¿Qué hay aquí?"
            onKeyDown={e => { if (e.key === 'Escape') onClose(); if (e.key === 'Enter' && list[0]) onChoose(list[0].id) }}
            className="w-full bg-transparent py-2 text-[15px] outline-none" />
          <button aria-label="Cancelar" onClick={onClose} className="text-dim hover:text-parch"><X size={15} /></button>
        </label>
        <div className="max-h-64 overflow-y-auto py-1">
          {list.length === 0 && <p className="px-3 py-3 text-[14px] italic text-dim">Ninguna entrada se llama así.</p>}
          {list.map(e => (
            <button key={e.id} onClick={() => onChoose(e.id)} className="flex w-full items-center gap-2.5 rounded-md px-3 py-1.5 text-left text-[15px] text-parch-2 hover:bg-night-3 hover:text-gold-2">
              <TypeIcon type={e.type} size={15} /> <span className="truncate">{e.title}</span>
            </button>
          ))}
        </div>
      </div>
    </>
  )
}

function MapPicker({ maps, current, newUrl, onPick, onCancel, onRefresh }: {
  maps: MapSummary[] | null; current?: string | null; newUrl: string
  onPick: (id: string) => void; onCancel?: () => void; onRefresh: () => void
}) {
  return (
    <section aria-labelledby="pick-map" className="mb-8 rounded-lg border border-bronze bg-night-2 p-5">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <h2 id="pick-map" className="display text-[1.4rem] text-parch">Elige un mapa de Gato MapMaker</h2>
        <div className="ml-auto flex gap-1.5">
          <button className="btn btn-ghost px-2" onClick={onRefresh} aria-label="Recargar la lista"><RefreshCw size={15} /></button>
          {onCancel && <button className="btn btn-ghost" onClick={onCancel}>Cancelar</button>}
          <a className="btn btn-gold" href={newUrl}><Plus size={15} aria-hidden /> Crear un mapa nuevo</a>
        </div>
      </div>
      {maps === null ? (
        <p className="flex items-center gap-2 text-[15px] text-mute"><Loader2 size={16} className="animate-spin" /> Buscando tus mapas…</p>
      ) : maps.length === 0 ? (
        <p className="text-[16px] text-parch-2">
          Aún no tienes mapas. Créalo en Gato MapMaker y al volver aparecerá aquí. Los mapas que hagas en
          {' '}<a className="text-gold-2 underline underline-offset-2" href="https://izukas017.github.io/gato-mapmaker/" target="_blank" rel="noreferrer">la web de Gato MapMaker <ExternalLink size={12} className="inline" /></a>{' '}
          también salen, porque comparten la biblioteca del navegador.
        </p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {maps.map(m => (
            <li key={m.id}>
              <button onClick={() => onPick(m.id)} aria-pressed={m.id === current}
                className={`group block w-full overflow-hidden rounded-lg border text-left transition-colors ${m.id === current ? 'border-gold' : 'border-bronze hover:border-gold-deep'}`}>
                <div className="aspect-[16/10] bg-night-3">
                  {m.thumb ? <img src={m.thumb} alt="" className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center text-gold/40"><MapIcon size={32} /></div>}
                </div>
                <div className="p-3">
                  <div className="display truncate text-[1.1rem] text-parch group-hover:text-gold-2">{m.name}</div>
                  <div className="text-[13px] text-dim">{m.width}×{m.height} casillas · {timeAgo(m.updatedAt)}</div>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
