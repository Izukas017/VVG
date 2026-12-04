import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { Search } from 'lucide-react'
import { db, TYPE_META } from '../db'
import type { EntryType } from '../types'
import { EntryCard } from '../components/EntryCard'

export function Explore() {
  const { worldId = '' } = useParams()
  const [params, setParams] = useSearchParams()
  const type = params.get('type') as EntryType | null
  const tag = params.get('tag')
  const [q, setQ] = useState('')
  const entries = useLiveQuery(() => db.entries.where('worldId').equals(worldId).toArray(), [worldId]) ?? []
  const tags = useMemo(() => [...new Set(entries.flatMap(e => e.tags))].sort(), [entries])
  const list = entries
    .filter(e => !type || e.type === type)
    .filter(e => !tag || e.tags.includes(tag))
    .filter(e => !q || e.title.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => a.title.localeCompare(b.title))
  const set = (k: string, v: string | null) => { const p = new URLSearchParams(params); if (v) p.set(k, v); else p.delete(k); setParams(p) }
  const chip = (active: boolean) => `rounded-full border px-3 py-1 text-sm ${active ? 'border-accent bg-accent/20 text-ink-100' : 'border-ink-700 text-ink-300 hover:bg-ink-850'}`

  return (
    <div className="mx-auto max-w-5xl px-8 py-10">
      <h1 className="mb-6 font-serif text-3xl font-bold">Explorar</h1>
      <div className="mb-4 flex items-center gap-2 rounded-lg border border-ink-800 bg-ink-900 px-3">
        <Search size={16} className="text-ink-500" />
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="Filtrar por título…" className="w-full bg-transparent py-2 text-sm outline-none" />
      </div>
      <div className="mb-3 flex flex-wrap gap-2">
        <button className={chip(!type)} onClick={() => set('type', null)}>Todo</button>
        {(Object.keys(TYPE_META) as EntryType[]).map(t => (
          <button key={t} className={chip(type === t)} onClick={() => set('type', t)}>{TYPE_META[t].plural}</button>
        ))}
      </div>
      {tags.length > 0 && (
        <div className="mb-6 flex flex-wrap gap-1.5">
          {tags.map(t => (
            <button key={t} onClick={() => set('tag', tag === t ? null : t)}
              className={`rounded px-2 py-0.5 text-xs ${tag === t ? 'bg-accent text-white' : 'bg-ink-850 text-ink-300'}`}>#{t}</button>
          ))}
        </div>
      )}
      {list.length === 0
        ? <p className="py-16 text-center text-ink-500">No hay entradas que coincidan</p>
        : <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">{list.map(e => <EntryCard key={e.id} e={e} />)}</div>}
    </div>
  )
}
