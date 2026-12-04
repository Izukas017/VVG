import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { CalendarPlus } from 'lucide-react'
import { db, TYPE_META, TYPES } from '../db'
import { calendarOf, compareDates, formatDate, formatRange } from '../calendar'
import type { EntryType } from '../types'
import { TypeIcon } from '../components/TypeIcon'

export function Timeline() {
  const { worldId = '' } = useParams()
  const world = useLiveQuery(() => db.worlds.get(worldId), [worldId])
  const entries = useLiveQuery(() => db.entries.where('worldId').equals(worldId).toArray(), [worldId]) ?? []
  const [hidden, setHidden] = useState<Set<EntryType>>(new Set())
  const cal = calendarOf(world)
  const dated = entries.filter(e => e.date && !hidden.has(e.type)).sort((a, b) => compareDates(a.date!, b.date!))
  const undated = entries.filter(e => !e.date && (e.type === 'event' || e.type === 'session'))
  const present = TYPES.filter(t => entries.some(e => e.type === t && e.date))

  // Agrupa por año para poner un hito en cada uno
  const years = new Map<number, typeof dated>()
  for (const e of dated) years.set(e.date!.year, [...(years.get(e.date!.year) ?? []), e])

  return (
    <div className="mx-auto max-w-[900px] px-6 pb-16 pt-10 sm:px-10">
      <h1 className="display text-[clamp(2.25rem,5vw,3.5rem)] leading-none text-parch">Línea temporal</h1>
      <p className="mt-2 text-[15px] text-dim">
        {dated.length} {dated.length === 1 ? 'entrada con fecha' : 'entradas con fecha'}. Pon fecha a cualquier entrada desde su panel «Cronología».
        {' '}<Link to={`/w/${worldId}/settings`} className="text-gold-2 hover:text-gold">Cambiar calendario</Link>
      </p>
      <div className="mt-6 gilt-rule" />

      {present.length > 1 && (
        <div role="group" aria-label="Mostrar tipos" className="mt-5 flex flex-wrap gap-1.5">
          {present.map(t => (
            <button key={t} className="btn py-1" aria-pressed={!hidden.has(t)}
              onClick={() => setHidden(h => { const n = new Set(h); if (n.has(t)) n.delete(t); else n.add(t); return n })}>
              <TypeIcon type={t} size={15} />{TYPE_META[t].plural}
            </button>
          ))}
        </div>
      )}

      {dated.length === 0 ? (
        <div className="mt-8 rounded-lg border border-dashed border-bronze-2 px-6 py-12 text-center">
          <CalendarPlus size={28} className="mx-auto mb-3 text-gold/70" aria-hidden />
          <p className="mx-auto max-w-[48ch] text-[17px] text-parch-2">Aún no hay nada fechado. Abre un evento, un personaje o una sesión y ponle año en «Cronología»: aparecerá aquí en orden.</p>
        </div>
      ) : (
        <ol className="relative mt-8 border-l border-gold-deep/60 pl-8">
          {[...years].map(([year, list]) => (
            <li key={year} className="mb-8">
              <div className="relative -ml-8 mb-3 flex items-center gap-3">
                <span aria-hidden className="h-3 w-3 -translate-x-1/2 rotate-45 border border-gold bg-night" />
                <h2 className="display text-[1.5rem] text-gold">{formatDate({ year }, cal)}</h2>
              </div>
              <ul className="space-y-2">
                {list.map(e => (
                  <li key={e.id}>
                    <Link to={`/w/${worldId}/e/${e.id}`} className="group flex gap-4 rounded-lg border border-bronze bg-night-2 p-3 transition-colors hover:border-gold-deep">
                      {e.image && <img src={e.image} alt="" className="h-16 w-16 shrink-0 rounded object-cover" />}
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 text-[13px] text-dim"><TypeIcon type={e.type} size={13} /> {TYPE_META[e.type].label} · {formatRange(e.date, e.endDate, cal)}</p>
                        <h3 className="display truncate text-[1.25rem] text-parch group-hover:text-gold-2">{e.title || 'Sin título'}</h3>
                        {e.summary && <p className="line-clamp-2 text-[15px] text-mute">{e.summary}</p>}
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      )}

      {undated.length > 0 && (
        <section className="mt-10" aria-labelledby="nodate">
          <h2 id="nodate" className="display text-[1.3rem] text-parch">Eventos y sesiones sin fecha</h2>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {undated.map(e => (
              <li key={e.id}><Link to={`/w/${worldId}/e/${e.id}`} className="btn py-1"><TypeIcon type={e.type} size={14} />{e.title || 'Sin título'}</Link></li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
