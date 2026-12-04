import { useLiveQuery } from 'dexie-react-hooks'
import { useParams } from 'react-router-dom'
import { RotateCcw, Trash2 } from 'lucide-react'
import { db, purgeEntry, restoreEntry, TYPE_META } from '../db'
import { TypeIcon } from '../components/TypeIcon'
import { timeAgo } from '../util'

export function Trash() {
  const { worldId = '' } = useParams()
  const items = useLiveQuery(() => db.trash.where('worldId').equals(worldId).reverse().sortBy('deletedAt'), [worldId])
  if (!items) return null
  return (
    <div className="mx-auto max-w-[900px] px-6 pb-16 pt-10 sm:px-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="display text-[clamp(2.25rem,5vw,3.5rem)] leading-none text-parch">Papelera</h1>
          <p className="mt-2 text-[15px] text-dim">Las entradas borradas se quedan aquí hasta que las restaures o las borres para siempre.</p>
        </div>
        {items.length > 0 && (
          <button className="btn btn-danger" onClick={async () => {
            if (confirm(`¿Borrar para siempre ${items.length} ${items.length === 1 ? 'entrada' : 'entradas'}? No se puede deshacer.`))
              for (const t of items) await purgeEntry(t.id)
          }}><Trash2 size={15} aria-hidden /> Vaciar papelera</button>
        )}
      </div>
      <div className="mt-6 gilt-rule" />
      {items.length === 0 ? (
        <p className="mt-8 rounded-lg border border-dashed border-bronze-2 px-6 py-12 text-center text-[17px] text-parch-2">La papelera está vacía.</p>
      ) : (
        <ul className="mt-6 divide-y divide-bronze/70 overflow-hidden rounded-lg border border-bronze">
          {items.map(t => (
            <li key={t.id} className="flex flex-wrap items-center gap-3 bg-night-2 px-4 py-3">
              <TypeIcon type={t.entry.type} size={17} className="text-gold/70" />
              <div className="min-w-0 flex-1">
                <p className="display truncate text-[1.15rem] text-parch">{t.entry.title || 'Sin título'}</p>
                <p className="text-[13px] text-dim">{TYPE_META[t.entry.type].label} · borrada {timeAgo(t.deletedAt)}</p>
              </div>
              <button className="btn py-1" onClick={() => restoreEntry(t.id)}><RotateCcw size={14} aria-hidden /> Restaurar</button>
              <button className="btn btn-ghost py-1 text-blood" onClick={() => { if (confirm(`¿Borrar "${t.entry.title}" para siempre?`)) purgeEntry(t.id) }}>Borrar para siempre</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
