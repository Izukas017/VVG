import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ArrowDown, ArrowUp, Search } from 'lucide-react'
import { db, TYPE_META, TYPES } from '../db'
import type { EntryType } from '../types'
import { TypeIcon } from '../components/TypeIcon'
import { timeAgo } from '../util'

type SortKey = 'title' | 'type' | 'updatedAt'

export function Explore() {
  const { worldId = '' } = useParams()
  const [params, setParams] = useSearchParams()
  const type = params.get('type') as EntryType | null
  const tag = params.get('tag')
  const [q, setQ] = useState('')
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'title', dir: 1 })
  const entries = useLiveQuery(() => db.entries.where('worldId').equals(worldId).toArray(), [worldId]) ?? []
  const tags = useMemo(() => [...new Set(entries.flatMap(e => e.tags))].sort(), [entries])
  const rows = entries
    .filter(e => !type || e.type === type)
    .filter(e => !tag || e.tags.includes(tag))
    .filter(e => !q || e.title.toLowerCase().includes(q.toLowerCase()) || e.summary.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => {
      const v = sort.key === 'title' ? a.title.localeCompare(b.title)
        : sort.key === 'type' ? TYPE_META[a.type].label.localeCompare(TYPE_META[b.type].label) : a.updatedAt - b.updatedAt
      return v * sort.dir
    })
  const set = (k: string, v: string | null) => { const p = new URLSearchParams(params); if (v) p.set(k, v); else p.delete(k); setParams(p) }
  const head = (key: SortKey, label: string, cls = '') => (
    <th scope="col" className={`py-2.5 pr-4 font-medium ${cls}`} aria-sort={sort.key === key ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none'}>
      <button onClick={() => setSort(s => ({ key, dir: s.key === key ? (s.dir === 1 ? -1 : 1) : 1 }))}
        className={`flex items-center gap-1 text-[14px] ${sort.key === key ? 'text-gold-2' : 'text-dim hover:text-parch'}`}>
        {label}{sort.key === key && (sort.dir === 1 ? <ArrowUp size={13} /> : <ArrowDown size={13} />)}
      </button>
    </th>
  )

  return (
    <div className="mx-auto max-w-[1100px] px-6 pb-16 pt-10 sm:px-10">
      <h1 className="display text-[clamp(2.25rem,5vw,3.5rem)] leading-none text-parch">{type ? TYPE_META[type].plural : 'Todas las entradas'}</h1>
      <p className="mt-2 text-[15px] text-dim">{rows.length} de {entries.length} entradas{tag && <> con la etiqueta <span className="text-gold-2">#{tag}</span></>}</p>
      <div className="mt-6 gilt-rule" />

      <div className="mt-6 flex flex-col gap-3 md:flex-row md:items-center">
        <label className="flex flex-1 items-center gap-2 rounded-md border border-bronze-2 bg-night-2 px-3 focus-within:border-gold">
          <Search size={17} className="text-dim" aria-hidden />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Filtrar por título o resumen"
            className="w-full bg-transparent py-2 text-[16px] outline-none" />
        </label>
        <div role="group" aria-label="Tipo" className="flex flex-wrap gap-1.5">
          <button className="btn" aria-pressed={!type} onClick={() => set('type', null)}>Todo</button>
          {TYPES.map(t => (
            <button key={t} className="btn" aria-pressed={type === t} onClick={() => set('type', type === t ? null : t)}>
              <TypeIcon type={t} size={15} />{TYPE_META[t].plural}
            </button>
          ))}
        </div>
      </div>
      {tags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Etiquetas">
          {tags.map(t => (
            <button key={t} onClick={() => set('tag', tag === t ? null : t)} aria-pressed={tag === t}
              className={`rounded-full border px-3 py-0.5 text-[14px] transition-colors ${tag === t ? 'border-gold bg-gold/15 text-gold-2' : 'border-bronze-2 text-mute hover:border-gold-deep hover:text-parch'}`}>#{t}</button>
          ))}
        </div>
      )}

      {rows.length === 0 ? (
        <div className="mt-8 rounded-lg border border-dashed border-bronze-2 px-6 py-12 text-center text-[17px] text-parch-2">
          {entries.length === 0 ? 'Todavía no hay entradas en este mundo.' : 'Ninguna entrada coincide con estos filtros.'}
          {(q || type || tag) && entries.length > 0 && (
            <div className="mt-4"><button className="btn" onClick={() => { setQ(''); setParams({}) }}>Quitar filtros</button></div>
          )}
        </div>
      ) : (
        <div className="mt-6 overflow-hidden rounded-lg border border-bronze">
          <table className="w-full table-fixed border-collapse text-left">
            <thead className="border-b border-bronze bg-night-2">
              <tr>
                {head('title', 'Título', 'pl-4 sm:w-[34%]')}
                {head('type', 'Tipo', 'hidden w-32 sm:table-cell')}
                <th scope="col" className="hidden py-2.5 pr-4 text-[14px] font-medium text-dim md:table-cell">Resumen</th>
                {head('updatedAt', 'Editado', 'w-32')}
              </tr>
            </thead>
            <tbody>
              {rows.map(e => (
                <tr key={e.id} className="border-b border-bronze/70 last:border-0 hover:bg-night-2">
                  <td className="py-3 pl-4 pr-4">
                    <Link to={`/w/${worldId}/e/${e.id}`} className="flex items-center gap-3">
                      <span className="h-9 w-9 shrink-0 overflow-hidden rounded border border-bronze-2 bg-night-3">
                        {e.image ? <img src={e.image} alt="" className="h-full w-full object-cover" /> : <span className="grid h-full place-items-center text-gold/60"><TypeIcon type={e.type} size={16} /></span>}
                      </span>
                      <span className="display truncate text-[1.1rem] text-parch hover:text-gold-2">{e.title || 'Sin título'}</span>
                    </Link>
                  </td>
                  <td className="hidden py-3 pr-4 text-[15px] text-mute sm:table-cell">{TYPE_META[e.type].label}</td>
                  <td className="hidden truncate py-3 pr-4 text-[15px] text-mute md:table-cell">{e.summary || '—'}</td>
                  <td className="py-3 pr-4 text-[14px] text-dim">{timeAgo(e.updatedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
