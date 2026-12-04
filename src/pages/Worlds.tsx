import { useLiveQuery } from 'dexie-react-hooks'
import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Download, Globe2, Plus, Trash2, Upload } from 'lucide-react'
import { createWorld, db, deleteWorld, exportWorld, importWorld } from '../db'
import { downloadJSON, timeAgo } from '../util'

export function Worlds() {
  const worlds = useLiveQuery(() => db.worlds.orderBy('updatedAt').reverse().toArray()) ?? []
  const counts = useLiveQuery(async () => {
    const m: Record<string, number> = {}
    await db.entries.each(e => { m[e.worldId] = (m[e.worldId] ?? 0) + 1 })
    return m
  }) ?? {}
  const [name, setName] = useState('')
  const [creating, setCreating] = useState(false)
  const navigate = useNavigate()
  const fileRef = useRef<HTMLInputElement>(null)

  const create = async () => {
    if (!name.trim()) return
    const id = await createWorld(name.trim())
    navigate(`/w/${id}`)
  }

  return (
    <div className="mx-auto max-w-5xl px-6 py-12">
      <header className="mb-10 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <img src="/favicon.svg" className="h-9 w-9" alt="" />
          <div>
            <h1 className="font-serif text-3xl font-semibold">Tus mundos</h1>
            <p className="text-sm text-ink-500">Todo se guarda en este dispositivo</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={() => fileRef.current?.click()}
            className="flex items-center gap-2 rounded-lg border border-ink-700 px-3 py-2 text-sm hover:bg-ink-850">
            <Upload size={16} /> Importar
          </button>
          <input ref={fileRef} type="file" accept="application/json" hidden onChange={async e => {
            const f = e.target.files?.[0]
            if (!f) return
            try { navigate(`/w/${await importWorld(JSON.parse(await f.text()))}`) }
            catch (err) { alert((err as Error).message) }
            e.target.value = ''
          }} />
          <button onClick={() => setCreating(true)}
            className="flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent/85">
            <Plus size={16} /> Nuevo mundo
          </button>
        </div>
      </header>

      {creating && (
        <div className="mb-8 flex gap-2 rounded-xl border border-ink-800 bg-ink-900 p-4">
          <input autoFocus value={name} onChange={e => setName(e.target.value)} placeholder="Nombre del mundo"
            onKeyDown={e => { if (e.key === 'Enter') create(); if (e.key === 'Escape') setCreating(false) }}
            className="flex-1 rounded-lg bg-ink-850 px-3 py-2 outline-none ring-accent focus:ring-2" />
          <button onClick={create} className="rounded-lg bg-accent px-4 text-sm font-medium text-white">Crear</button>
        </div>
      )}

      {worlds.length === 0 && !creating ? (
        <div className="rounded-2xl border border-dashed border-ink-700 py-20 text-center">
          <Globe2 className="mx-auto mb-4 text-ink-500" size={40} />
          <p className="mb-4 text-ink-300">Aún no tienes ningún mundo</p>
          <button onClick={() => setCreating(true)} className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white">Crea el primero</button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {worlds.map(w => (
            <Link key={w.id} to={`/w/${w.id}`}
              className="group relative overflow-hidden rounded-2xl border border-ink-800 bg-ink-900 transition hover:border-ink-700">
              <div className="h-24" style={{ background: `linear-gradient(135deg, ${w.color}, ${w.color}22)` }} />
              <div className="p-4">
                <h2 className="font-serif text-lg font-semibold">{w.name}</h2>
                <p className="text-xs text-ink-500">{counts[w.id] ?? 0} entradas · editado {timeAgo(w.updatedAt)}</p>
              </div>
              <div className="absolute right-2 top-2 flex gap-1 opacity-0 transition group-hover:opacity-100">
                <button title="Exportar" onClick={async e => { e.preventDefault(); downloadJSON(`${w.name}.vvg.json`, await exportWorld(w.id)) }}
                  className="rounded-lg bg-black/40 p-1.5 hover:bg-black/60"><Download size={14} /></button>
                <button title="Borrar" onClick={e => { e.preventDefault(); if (confirm(`¿Borrar "${w.name}" y todas sus entradas?`)) deleteWorld(w.id) }}
                  className="rounded-lg bg-black/40 p-1.5 hover:bg-red-500/70"><Trash2 size={14} /></button>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
