import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { createEntry, db, TYPE_META } from '../db'
import type { EntryType } from '../types'
import { EntryCard } from '../components/EntryCard'
import { TypeIcon } from '../components/TypeIcon'

export function WorldHome() {
  const { worldId = '' } = useParams()
  const world = useLiveQuery(() => db.worlds.get(worldId), [worldId])
  return world ? <WorldHomeView key={worldId} worldId={worldId} name={world.name} description={world.description} color={world.color} /> : null
}

function WorldHomeView({ worldId, color, ...init }: { worldId: string; name: string; description: string; color: string }) {
  const [name, setName] = useState(init.name)
  const [description, setDescription] = useState(init.description)
  const navigate = useNavigate()
  const entries = useLiveQuery(() => db.entries.where('worldId').equals(worldId).toArray(), [worldId]) ?? []
  const recent = [...entries].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 8)
  const types = Object.keys(TYPE_META) as EntryType[]

  return (
    <div>
      <div className="relative h-48 overflow-hidden" style={{ background: `radial-gradient(120% 120% at 0% 0%, ${color}, ${color}10 60%, transparent)` }}>
        <div className="absolute inset-x-0 bottom-0 mx-auto max-w-5xl px-8 pb-6">
          <input value={name} onChange={e => { setName(e.target.value); db.worlds.update(worldId, { name: e.target.value }) }}
            className="w-full bg-transparent font-serif text-4xl font-bold outline-none" />
          <input value={description} placeholder="Añade una descripción de tu mundo…"
            onChange={e => { setDescription(e.target.value); db.worlds.update(worldId, { description: e.target.value }) }}
            className="mt-1 w-full bg-transparent text-ink-300 outline-none placeholder:text-ink-500" />
        </div>
      </div>
      <div className="mx-auto max-w-5xl space-y-10 px-8 py-8">
        <section>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-ink-500">Secciones</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {types.map(t => {
              const n = entries.filter(e => e.type === t).length
              return (
                <Link key={t} to={`/w/${worldId}/explore?type=${t}`}
                  className="rounded-xl border border-ink-800 bg-ink-900 p-4 transition hover:border-ink-700">
                  <TypeIcon type={t} size={20} />
                  <div className="mt-3 font-medium">{TYPE_META[t].plural}</div>
                  <div className="text-xs text-ink-500">{n} {n === 1 ? 'entrada' : 'entradas'}</div>
                </Link>
              )
            })}
          </div>
        </section>
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-ink-500">Editado recientemente</h2>
            <div className="flex gap-1">
              {types.map(t => (
                <button key={t} title={`Nuevo ${TYPE_META[t].label.toLowerCase()}`}
                  onClick={async () => navigate(`/w/${worldId}/e/${await createEntry(worldId, { type: t, title: `Nuevo ${TYPE_META[t].label.toLowerCase()}` })}`)}
                  className="rounded-lg border border-ink-800 p-2 hover:bg-ink-850"><TypeIcon type={t} size={14} /></button>
              ))}
            </div>
          </div>
          {recent.length === 0
            ? <p className="rounded-xl border border-dashed border-ink-700 py-10 text-center text-sm text-ink-500">Crea tu primera entrada con los botones de arriba</p>
            : <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">{recent.map(e => <EntryCard key={e.id} e={e} />)}</div>}
        </section>
      </div>
    </div>
  )
}
