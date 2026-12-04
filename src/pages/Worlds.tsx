import { useLiveQuery } from 'dexie-react-hooks'
import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Download, Plus, Trash2, Upload } from 'lucide-react'
import { createWorld, db, deleteWorld, exportWorld, importWorld } from '../db'
import { downloadJSON, timeAgo } from '../util'

export function Worlds() {
  const worlds = useLiveQuery(() => db.worlds.orderBy('updatedAt').reverse().toArray())
  const counts = useLiveQuery(async () => {
    const m: Record<string, number> = {}
    await db.entries.each(e => { m[e.worldId] = (m[e.worldId] ?? 0) + 1 })
    return m
  }) ?? {}
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const navigate = useNavigate()
  const fileRef = useRef<HTMLInputElement>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  const [needsName, setNeedsName] = useState(false)

  const create = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) { setNeedsName(true); nameRef.current?.focus(); return }
    navigate(`/w/${await createWorld(name.trim())}`)
  }

  return (
    <div className="min-h-full bg-sienna p-3 sm:p-6 lg:p-10" style={{ ['--board' as string]: 'var(--color-sienna)' }}>
      <div className="leaf leaf-holes mx-auto max-w-[980px] px-6 py-8 sm:pl-14 sm:pr-10 lg:py-12">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-ink pb-6">
          <div>
            <p className="cond text-[clamp(3.5rem,9vw,6rem)] font-bold uppercase leading-[0.85] tracking-[-0.02em]">VVG</p>
            <h1 className="mt-3 font-serif text-[1.375rem] text-ink-2">Los manuales de tus campañas. Gratis, abiertos y guardados en este equipo.</h1>
          </div>
          <div className="flex gap-2">
            <button onClick={() => fileRef.current?.click()} className="btn"><Upload size={14} aria-hidden /> Importar</button>
            <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={async e => {
              const f = e.target.files?.[0]
              if (!f) return
              setError(null)
              try { navigate(`/w/${await importWorld(JSON.parse(await f.text()))}`) }
              catch { setError(`"${f.name}" no es un mundo exportado de VVG. Exporta uno desde esta lista y vuelve a probar.`) }
              e.target.value = ''
            }} />
          </div>
        </header>

        {error && <p role="alert" className="mt-4 border border-vermilion px-4 py-2 text-[15px] text-vermilion">{error}</p>}

        <form onSubmit={create} className="mt-6 flex flex-wrap gap-2">
          <label htmlFor="new-world" className="sr-only">Nombre del nuevo mundo</label>
          <input id="new-world" ref={nameRef} value={name} aria-invalid={needsName} aria-describedby={needsName ? 'name-hint' : undefined}
            onChange={e => { setName(e.target.value); setNeedsName(false) }} placeholder="Nombre del nuevo mundo, p. ej. Las Marcas de Ceniza"
            className="field min-w-[240px] flex-1" />
          <button type="submit" className="btn btn-primary"><Plus size={15} aria-hidden /> Crear mundo</button>
        </form>
        {needsName && <p id="name-hint" className="mt-2 font-serif text-[16px] italic text-vermilion">Ponle un nombre al mundo para crearlo.</p>}

        <section className="mt-10" aria-labelledby="mine">
          <h2 id="mine" className="cond mb-2 text-[22px] font-bold uppercase tracking-[0.02em]">Tus mundos</h2>
          {worlds && worlds.length === 0 ? (
            <p className="border border-dashed border-ink-3 px-6 py-10 text-center font-serif text-[18px] text-ink-2">
              Aún no hay ningún mundo. Ponle nombre arriba y empieza a llenarlo.
            </p>
          ) : (
            <ul className="border-t border-ink">
              {worlds?.map(w => (
                <li key={w.id} className="group flex items-center gap-4 border-b border-ink/25 hover:bg-leaf-2">
                  <Link to={`/w/${w.id}`} className="flex min-w-0 flex-1 items-baseline gap-4 py-3">
                    <span className="cond max-w-full shrink-0 truncate text-[24px] font-bold uppercase leading-tight sm:max-w-[55%]">{w.name}</span>
                    <span className="hidden truncate font-serif text-[16px] text-ink-2 sm:inline">{w.description}</span>
                  </Link>
                  <span className="label shrink-0 text-ink-2">{String(counts[w.id] ?? 0).padStart(3, '0')} entradas</span>
                  <span className="label hidden w-24 shrink-0 text-right text-ink-2 md:inline">{timeAgo(w.updatedAt)}</span>
                  <div className="flex shrink-0 gap-1 pr-2">
                    <button title="Exportar a JSON" aria-label={`Exportar ${w.name}`} onClick={async () => downloadJSON(`${w.name}.vvg.json`, await exportWorld(w.id))}
                      className="btn px-1.5 py-1"><Download size={14} /></button>
                    <button title="Borrar mundo" aria-label={`Borrar ${w.name}`} onClick={() => { if (confirm(`¿Borrar "${w.name}" con todas sus entradas? No se puede deshacer; exporta antes si quieres una copia.`)) deleteWorld(w.id) }}
                      className="btn btn-danger px-1.5 py-1"><Trash2 size={14} /></button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
