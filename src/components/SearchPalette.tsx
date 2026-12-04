import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search } from 'lucide-react'
import { db } from '../db'
import { TypeIcon } from './TypeIcon'

export function SearchPalette({ worldId, open, onClose }: { worldId: string; open: boolean; onClose: () => void }) {
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(0)
  const navigate = useNavigate()
  const entries = useLiveQuery(() => db.entries.where('worldId').equals(worldId).toArray(), [worldId]) ?? []
  const results = useMemo(() => {
    const s = q.trim().toLowerCase()
    const list = s
      ? entries.filter(e => e.title.toLowerCase().includes(s) || e.summary.toLowerCase().includes(s) || e.tags.some(t => t.toLowerCase().includes(s)))
      : [...entries].sort((a, b) => b.updatedAt - a.updatedAt)
    return list.slice(0, 12)
  }, [q, entries])
  useEffect(() => { setSel(0) }, [q])
  useEffect(() => { if (open) setQ('') }, [open])
  if (!open) return null
  const go = (id: string) => { navigate(`/w/${worldId}/e/${id}`); onClose() }
  return (
    <div className="fixed inset-0 z-40 flex items-start justify-center bg-black/60 pt-[15vh]" onMouseDown={onClose}>
      <div className="w-full max-w-lg overflow-hidden rounded-xl border border-ink-700 bg-ink-900 shadow-2xl" onMouseDown={e => e.stopPropagation()}>
        <div className="flex items-center gap-2 border-b border-ink-800 px-4">
          <Search size={16} className="text-ink-500" />
          <input autoFocus value={q} onChange={e => setQ(e.target.value)} placeholder="Buscar entradas…"
            onKeyDown={e => {
              if (e.key === 'Escape') onClose()
              if (e.key === 'ArrowDown') { e.preventDefault(); setSel(s => Math.min(s + 1, results.length - 1)) }
              if (e.key === 'ArrowUp') { e.preventDefault(); setSel(s => Math.max(s - 1, 0)) }
              if (e.key === 'Enter' && results[sel]) go(results[sel].id)
            }}
            className="w-full bg-transparent py-3 text-sm outline-none placeholder:text-ink-500" />
        </div>
        <div className="max-h-80 overflow-y-auto p-1">
          {results.length === 0 && <div className="px-3 py-6 text-center text-sm text-ink-500">Nada por aquí</div>}
          {results.map((e, i) => (
            <button key={e.id} onClick={() => go(e.id)} onMouseEnter={() => setSel(i)}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left ${i === sel ? 'bg-ink-800' : ''}`}>
              <TypeIcon type={e.type} />
              <div className="min-w-0">
                <div className="truncate text-sm">{e.title}</div>
                {e.summary && <div className="truncate text-xs text-ink-500">{e.summary}</div>}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
