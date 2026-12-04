import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { callNumber, createEntry, db, TYPE_META, TYPES } from '../db'
import type { EntryType } from '../types'
import { TypeMark } from '../components/TypeIcon'
import { timeAgo } from '../util'

export function WorldHome() {
  const { worldId = '' } = useParams()
  const world = useLiveQuery(() => db.worlds.get(worldId), [worldId])
  return world ? <WorldHomeView key={worldId} worldId={worldId} name={world.name} description={world.description} /> : null
}

function WorldHomeView({ worldId, ...init }: { worldId: string; name: string; description: string }) {
  const [name, setName] = useState(init.name)
  const [description, setDescription] = useState(init.description)
  const navigate = useNavigate()
  const entries = useLiveQuery(() => db.entries.where('worldId').equals(worldId).toArray(), [worldId]) ?? []
  const recent = [...entries].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 8)
  const create = async (t: EntryType) =>
    navigate(`/w/${worldId}/e/${await createEntry(worldId, { type: t, title: `Nuevo ${TYPE_META[t].label.toLowerCase()}` })}`)

  return (
    <div className="leaf leaf-holes mx-auto max-w-[1100px] px-6 py-8 sm:pl-14 sm:pr-10 lg:py-10">
      <header className="border-b border-ink pb-6">
        <textarea aria-label="Nombre del mundo" value={name} rows={1}
          onKeyDown={e => { if (e.key === 'Enter') e.preventDefault() }}
          onChange={e => { const v = e.target.value.replace(/\n/g, ' '); setName(v); db.worlds.update(worldId, { name: v }) }}
          className="autosize cond w-full bg-transparent text-[clamp(2.25rem,6vw,4.75rem)] font-bold uppercase leading-[0.95] tracking-[-0.01em] outline-none" />
        <textarea aria-label="Descripción del mundo" value={description} rows={1}
          placeholder="Describe tu mundo en un par de frases: tono, época, el conflicto que mueve la campaña…"
          onChange={e => { setDescription(e.target.value); db.worlds.update(worldId, { description: e.target.value }) }}
          className="autosize mt-3 w-full max-w-[62ch] bg-transparent font-serif text-[1.25rem] leading-snug text-ink-2 outline-none" />
      </header>

      <section className="mt-8" aria-labelledby="contents">
        <h2 id="contents" className="cond mb-3 text-[22px] font-bold uppercase tracking-[0.02em]">Contenido</h2>
        <table className="w-full border-collapse text-left">
          <tbody>
            {TYPES.map(t => {
              const of = entries.filter(e => e.type === t).sort((a, b) => b.updatedAt - a.updatedAt)
              return (
                <tr key={t} className="border-t border-ink/25 first:border-t-ink">
                  <td className="w-8 py-3 pr-2"><TypeMark type={t} size={16} /></td>
                  <td className="py-3">
                    <Link to={`/w/${worldId}/explore?type=${t}`} className="cond text-[19px] font-semibold uppercase tracking-[0.02em] hover:underline hover:underline-offset-4">
                      {TYPE_META[t].plural}
                    </Link>
                  </td>
                  <td className="hidden py-3 font-serif text-[16px] text-ink-2 md:table-cell">
                    {of[0] ? <>Último: <Link to={`/w/${worldId}/e/${of[0].id}`} className="text-ink underline decoration-ink-3 underline-offset-2">{of[0].title}</Link></> : <span className="italic">Sin entradas</span>}
                  </td>
                  <td className="w-24 py-3 text-right font-mono text-[13px]">{String(of.length).padStart(3, '0')}</td>
                  <td className="w-12 py-3 pl-3 text-right">
                    <button onClick={() => create(t)} aria-label={`Nuevo ${TYPE_META[t].label.toLowerCase()}`} title={`Nuevo ${TYPE_META[t].label.toLowerCase()}`}
                      className="btn px-1.5 py-1"><Plus size={14} /></button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </section>

      <section className="mt-12" aria-labelledby="recent">
        <h2 id="recent" className="cond mb-3 text-[22px] font-bold uppercase tracking-[0.02em]">Editado hace poco</h2>
        {recent.length === 0 ? (
          <div className="border border-dashed border-ink-3 px-6 py-10 text-center">
            <p className="mb-4 font-serif text-[18px] text-ink-2">Este manual está en blanco. Empieza por el PNJ que más vaya a salir en la próxima sesión.</p>
            <button onClick={() => create('character')} className="btn btn-primary"><Plus size={15} /> Nuevo personaje</button>
          </div>
        ) : (
          <ul className="border-t border-ink">
            {recent.map(e => (
              <li key={e.id} className="border-b border-ink/25">
                <Link to={`/w/${worldId}/e/${e.id}`} className="grid grid-cols-[auto_1fr_auto] items-baseline gap-x-4 py-2.5 hover:bg-leaf-2 sm:grid-cols-[5.5rem_auto_1fr_auto]">
                  <span className="label hidden text-ink-2 sm:block">{callNumber(e, entries)}</span>
                  <span className="flex items-center gap-2 self-center"><TypeMark type={e.type} /><span className="cond text-[17px] font-semibold uppercase">{e.title}</span></span>
                  <span className="truncate font-serif text-[16px] text-ink-2">{e.summary}</span>
                  <span className="label text-ink-2">{timeAgo(e.updatedAt)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
