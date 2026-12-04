import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ChevronRight, Plus } from 'lucide-react'
import { createEntry, db, TYPE_META, TYPES } from '../db'
import type { EntryType, World } from '../types'
import { TypeIcon } from '../components/TypeIcon'
import { Cover } from '../components/Cover'
import { timeAgo } from '../util'

export function WorldHome() {
  const { worldId = '' } = useParams()
  const world = useLiveQuery(() => db.worlds.get(worldId), [worldId])
  return world ? <WorldHomeView key={worldId} world={world} /> : null
}

function WorldHomeView({ world }: { world: World }) {
  const worldId = world.id
  const [name, setName] = useState(world.name)
  const [description, setDescription] = useState(world.description)
  const navigate = useNavigate()
  const entries = useLiveQuery(() => db.entries.where('worldId').equals(worldId).toArray(), [worldId]) ?? []
  const recent = [...entries].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 6)
  const create = async (t: EntryType) =>
    navigate(`/w/${worldId}/e/${await createEntry(worldId, { type: t, title: `Nuevo ${TYPE_META[t].label.toLowerCase()}` })}`)

  return (
    <div>
      <Cover image={world.cover} initial={name.charAt(0)} onChange={cover => db.worlds.update(worldId, { cover })}>
        <div className="mx-auto max-w-[1100px] px-6 pb-8 sm:px-10">
          <textarea aria-label="Nombre del mundo" value={name} rows={1}
            onKeyDown={e => { if (e.key === 'Enter') e.preventDefault() }}
            onChange={e => { const v = e.target.value.replace(/\n/g, ' '); setName(v); db.worlds.update(worldId, { name: v }) }}
            className="autosize display w-full bg-transparent text-[clamp(2.5rem,6vw,4.5rem)] leading-[1.02] text-parch outline-none [text-shadow:0_2px_24px_rgb(0_0_0/0.6)]" />
          <textarea aria-label="Descripción del mundo" value={description} rows={1}
            placeholder="Describe tu mundo en un par de frases: tono, época, el conflicto que mueve la campaña…"
            onChange={e => { setDescription(e.target.value); db.worlds.update(worldId, { description: e.target.value }) }}
            className="autosize mt-2 w-full max-w-[60ch] bg-transparent text-[1.2rem] leading-snug text-parch-2 outline-none [text-shadow:0_1px_12px_rgb(0_0_0/0.7)]" />
        </div>
      </Cover>

      <div className="mx-auto max-w-[1100px] px-6 pb-16 sm:px-10">
        <div className="gilt-rule" />
        <section className="mt-10" aria-labelledby="contents">
          <h2 id="contents" className="display mb-4 text-[1.75rem] text-parch">Contenido</h2>
          <div className="grid overflow-hidden rounded-xl border border-bronze bg-night-2 sm:grid-cols-2 lg:grid-cols-3 [&>*]:border-bronze [&>*]:border-b sm:[&>*:nth-child(odd)]:border-r lg:[&>*]:border-r-0 lg:[&>*:not(:nth-child(3n))]:border-r lg:[&>*:nth-last-child(-n+3)]:border-b-0">
            {TYPES.map(t => {
              const of = entries.filter(e => e.type === t)
              return (
                <div key={t} className="group flex items-center gap-4 p-4 transition-colors hover:bg-night-3">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-md border border-bronze-2 bg-night-3 text-gold"><TypeIcon type={t} size={20} /></span>
                  <Link to={`/w/${worldId}/explore?type=${t}`} className="min-w-0 flex-1">
                    <span className="display block text-[1.2rem] text-parch group-hover:text-gold-2">{TYPE_META[t].plural}</span>
                    <span className="text-[14px] text-dim">{of.length} {of.length === 1 ? 'entrada' : 'entradas'}</span>
                  </Link>
                  <button onClick={() => create(t)} aria-label={`Nuevo ${TYPE_META[t].label.toLowerCase()}`} title={`Nuevo ${TYPE_META[t].label.toLowerCase()}`}
                    className="btn btn-ghost px-2"><Plus size={17} /></button>
                </div>
              )
            })}
          </div>
        </section>

        <section className="mt-12" aria-labelledby="recent">
          <div className="mb-4 flex items-baseline justify-between">
            <h2 id="recent" className="display text-[1.75rem] text-parch">Escrito hace poco</h2>
            {entries.length > 6 && <Link to={`/w/${worldId}/explore`} className="flex items-center gap-1 text-[15px] text-gold-2 hover:text-gold">Ver todo <ChevronRight size={15} /></Link>}
          </div>
          {recent.length === 0 ? (
            <div className="rounded-lg border border-dashed border-bronze-2 px-6 py-12 text-center">
              <p className="mx-auto mb-5 max-w-[46ch] text-[18px] text-parch-2">Las páginas de este mundo están en blanco. Empieza por el personaje que más vaya a salir en la próxima sesión.</p>
              <button onClick={() => create('character')} className="btn btn-gold"><Plus size={16} /> Nuevo personaje</button>
            </div>
          ) : (
            <ul className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {recent.map(e => (
                <li key={e.id}>
                  <Link to={`/w/${worldId}/e/${e.id}`} className="group block overflow-hidden rounded-lg border border-bronze bg-night-2 transition-colors hover:border-gold-deep">
                    {e.image && (
                      <div className="relative aspect-[16/9] overflow-hidden bg-night-3">
                        <img src={e.image} alt="" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                      </div>
                    )}
                    <div className="p-4">
                      <h3 className="display truncate text-[1.25rem] text-parch group-hover:text-gold-2">{e.title}</h3>
                      <p className="mt-0.5 line-clamp-1 text-[15px] text-mute">{e.summary || TYPE_META[e.type].label}</p>
                      <p className="mt-3 flex items-center gap-1.5 text-[13px] text-dim"><TypeIcon type={e.type} size={13} /> {TYPE_META[e.type].label} · {timeAgo(e.updatedAt)}</p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
