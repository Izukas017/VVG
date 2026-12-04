import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Dices, Plus } from 'lucide-react'
import { createEntry, db } from '../db'
import { BUILTIN_TEMPLATES } from '../templates'
import { TypeIcon } from '../components/TypeIcon'
import type { Entry } from '../types'

const num = (e: Entry) => parseInt(e.infobox.find(f => f.key === 'Número')?.value ?? '', 10)
const field = (e: Entry, k: string) => e.infobox.find(f => f.key === k)?.value

export function Sessions() {
  const { worldId = '' } = useParams()
  const navigate = useNavigate()
  const all = useLiveQuery(() => db.entries.where('worldId').equals(worldId).toArray(), [worldId])
  if (!all) return null
  const byId = new Map(all.map(e => [e.id, e]))
  const sessions = all.filter(e => e.type === 'session')
    .sort((a, b) => (num(b) || 0) - (num(a) || 0) || b.createdAt - a.createdAt)

  const create = async () => {
    const t = BUILTIN_TEMPLATES.find(t => t.id === 'b-session')!
    const n = Math.max(0, ...sessions.map(s => num(s) || 0)) + 1
    const id = await createEntry(worldId, {
      type: 'session', title: `Sesión ${n}`, content: structuredClone(t.content),
      infobox: [{ key: 'Número', value: String(n) }, { key: 'Fecha real', value: new Date().toLocaleDateString('es-ES') }, { key: 'Jugadores', value: '' }],
    })
    navigate(`/w/${worldId}/e/${id}`)
  }

  return (
    <div className="mx-auto max-w-[900px] px-6 pb-16 pt-10 sm:px-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="display text-[clamp(2.25rem,5vw,3.5rem)] leading-none text-parch">Diario de sesiones</h1>
          <p className="mt-2 text-[15px] text-dim">{sessions.length} {sessions.length === 1 ? 'sesión' : 'sesiones'}. Menciona con @ a quien apareció y quedará enlazado.</p>
        </div>
        <button onClick={create} className="btn btn-gold"><Plus size={16} aria-hidden /> Nueva sesión</button>
      </div>
      <div className="mt-6 gilt-rule" />
      {sessions.length === 0 ? (
        <div className="mt-8 rounded-lg border border-dashed border-bronze-2 px-6 py-12 text-center">
          <Dices size={28} className="mx-auto mb-3 text-gold/70" aria-hidden />
          <p className="mx-auto max-w-[46ch] text-[17px] text-parch-2">Apunta aquí lo que pasa en cada partida: resumen, botín y cabos sueltos para la próxima.</p>
        </div>
      ) : (
        <ol className="mt-8 space-y-4">
          {sessions.map(s => {
            const met = s.links.map(id => byId.get(id)).filter((e): e is Entry => !!e && e.type !== 'session')
            return (
              <li key={s.id} className="rounded-lg border border-bronze bg-night-2 transition-colors hover:border-gold-deep">
                <Link to={`/w/${worldId}/e/${s.id}`} className="group block p-4">
                  <p className="text-[13px] text-dim">{[num(s) ? `Sesión ${num(s)}` : null, field(s, 'Fecha real'), field(s, 'Jugadores')].filter(Boolean).join(' · ')}</p>
                  <h2 className="display text-[1.4rem] text-parch group-hover:text-gold-2">{s.title || 'Sin título'}</h2>
                  {s.summary && <p className="mt-0.5 text-[15px] text-mute">{s.summary}</p>}
                </Link>
                {met.length > 0 && (
                  <ul className="flex flex-wrap gap-1.5 border-t border-bronze/70 px-4 py-2.5" aria-label="Aparecen">
                    {met.map(e => (
                      <li key={e.id}><Link to={`/w/${worldId}/e/${e.id}`} className="flex items-center gap-1.5 rounded-full border border-bronze-2 px-2.5 py-0.5 text-[14px] text-parch-2 hover:border-gold-deep hover:text-gold-2">
                        <TypeIcon type={e.type} size={13} className="text-gold/70" />{e.title}</Link></li>
                    ))}
                  </ul>
                )}
              </li>
            )
          })}
        </ol>
      )}
    </div>
  )
}
