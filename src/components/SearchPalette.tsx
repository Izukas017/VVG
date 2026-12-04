import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search } from 'lucide-react'
import { callNumber, db } from '../db'
import { TypeMark } from './TypeIcon'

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
    <div className="fixed inset-0 z-40 flex items-start justify-center bg-ink/55 px-3 pt-[12vh]" onMouseDown={onClose}>
      <div role="dialog" aria-label="Buscar entradas" className="leaf w-full max-w-xl" onMouseDown={e => e.stopPropagation()}>
        <div className="flex items-center gap-2 border-b border-ink px-4">
          <Search size={17} aria-hidden />
          <input autoFocus value={q} onChange={e => setQ(e.target.value)} placeholder="Busca por nombre, resumen o etiqueta"
            onKeyDown={e => {
              if (e.key === 'Escape') onClose()
              if (e.key === 'ArrowDown') { e.preventDefault(); setSel(s => Math.min(s + 1, results.length - 1)) }
              if (e.key === 'ArrowUp') { e.preventDefault(); setSel(s => Math.max(s - 1, 0)) }
              if (e.key === 'Enter' && results[sel]) go(results[sel].id)
            }}
            className="w-full bg-transparent py-3.5 text-[17px] outline-none" />
        </div>
        <div className="max-h-[60vh] overflow-y-auto p-1">
          {results.length === 0 && <div className="px-3 py-8 text-center font-serif text-[17px] italic text-ink-2">{entries.length ? 'Nada coincide con esa búsqueda.' : 'Este mundo aún no tiene entradas.'}</div>}
          {results.map((e, i) => (
            <button key={e.id} onClick={() => go(e.id)} onMouseEnter={() => setSel(i)}
              className={`flex w-full items-center gap-3 px-3 py-2 text-left ${i === sel ? 'bg-ink text-leaf' : ''}`}>
              <TypeMark type={e.type} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[15px] font-semibold">{e.title}</div>
                {e.summary && <div className={`truncate font-serif text-[15px] ${i === sel ? 'text-leaf/80' : 'text-ink-2'}`}>{e.summary}</div>}
              </div>
              <span className={`font-mono text-[11px] ${i === sel ? 'text-leaf/80' : 'text-ink-2'}`}>{callNumber(e, entries)}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
