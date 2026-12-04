import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ArrowDown, ArrowUp, Search } from 'lucide-react'
import { callNumber, db, TYPE_META, TYPES } from '../db'
import type { EntryType } from '../types'
import { TypeMark } from '../components/TypeIcon'
import { timeAgo } from '../util'

type SortKey = 'code' | 'title' | 'updatedAt'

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
    .map(e => ({ e, code: callNumber(e, entries) }))
    .sort((a, b) => {
      const v = sort.key === 'title' ? a.e.title.localeCompare(b.e.title)
        : sort.key === 'code' ? a.code.localeCompare(b.code) : a.e.updatedAt - b.e.updatedAt
      return v * sort.dir
    })
  const set = (k: string, v: string | null) => { const p = new URLSearchParams(params); if (v) p.set(k, v); else p.delete(k); setParams(p) }
  const head = (key: SortKey, label: string, cls = '') => (
    <th scope="col" className={`py-2 pr-4 ${cls}`} aria-sort={sort.key === key ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none'}>
      <button onClick={() => setSort(s => ({ key, dir: s.key === key ? (s.dir === 1 ? -1 : 1) : 1 }))} className="label flex items-center gap-1 text-ink">
        {label}{sort.key === key && (sort.dir === 1 ? <ArrowUp size={11} /> : <ArrowDown size={11} />)}
      </button>
    </th>
  )

  return (
    <div className="leaf leaf-holes mx-auto max-w-[1100px] px-6 py-8 sm:pl-14 sm:pr-10 lg:py-10">
      <h1 className="cond text-[clamp(2.25rem,5vw,3.75rem)] font-bold uppercase leading-none">
        {type ? TYPE_META[type].plural : 'Todas las entradas'}
      </h1>
      <p className="label mt-2 text-ink-2">{rows.length} de {entries.length} entradas{tag && ` · etiqueta #${tag}`}</p>

      <div className="mt-6 flex flex-wrap items-center gap-2 border-y border-ink py-3">
        <label className="flex min-w-[220px] flex-1 items-center gap-2 border border-ink bg-leaf px-3">
          <Search size={15} aria-hidden />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Filtrar por título o resumen"
            className="w-full bg-transparent py-1.5 text-[15px] outline-none" />
        </label>
        <div role="group" aria-label="Tipo" className="flex flex-wrap gap-1">
          <button className="btn" aria-pressed={!type} onClick={() => set('type', null)}>Todo</button>
          {TYPES.map(t => (
            <button key={t} className="btn" aria-pressed={type === t} onClick={() => set('type', type === t ? null : t)}>
              <TypeMark type={t} size={9} />{TYPE_META[t].plural}
            </button>
          ))}
        </div>
      </div>
      {tags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Etiquetas">
          {tags.map(t => (
            <button key={t} onClick={() => set('tag', tag === t ? null : t)} aria-pressed={tag === t}
              className={`label border px-2 py-1 ${tag === t ? 'border-ink bg-ink text-leaf' : 'border-ink-3 text-ink-2 hover:border-ink hover:text-ink'}`}>#{t}</button>
          ))}
        </div>
      )}

      {rows.length === 0 ? (
        <div className="mt-8 border border-dashed border-ink-3 px-6 py-12 text-center font-serif text-[18px] text-ink-2">
          {entries.length === 0 ? 'Todavía no hay entradas en este mundo.' : 'Ninguna entrada coincide con estos filtros.'}
          {(q || type || tag) && entries.length > 0 && (
            <div className="mt-4"><button className="btn" onClick={() => { setQ(''); setParams({}) }}>Quitar filtros</button></div>
          )}
        </div>
      ) : (
        <table className="mt-6 w-full border-collapse text-left">
          <thead className="border-b border-ink">
            <tr>
              {head('code', 'Código', 'w-24')}
              {head('title', 'Título')}
              <th scope="col" className="label hidden py-2 pr-4 text-ink md:table-cell">Resumen</th>
              {head('updatedAt', 'Editado', 'w-28')}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ e, code }) => (
              <tr key={e.id} className="border-b border-ink/20 hover:bg-leaf-2">
                <td className="py-2.5 pr-4 font-mono text-[12px] text-ink-2">{code}</td>
                <td className="py-2.5 pr-4">
                  <Link to={`/w/${worldId}/e/${e.id}`} className="flex items-center gap-2 font-semibold hover:underline hover:underline-offset-4">
                    <TypeMark type={e.type} />{e.title || 'Sin título'}
                  </Link>
                </td>
                <td className="hidden max-w-0 truncate py-2.5 pr-4 font-serif text-[16px] text-ink-2 md:table-cell">{e.summary || '—'}</td>
                <td className="label py-2.5 text-ink-2">{timeAgo(e.updatedAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
