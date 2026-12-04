import { useLiveQuery } from 'dexie-react-hooks'
import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Cloud, Download, Plus, Trash2, Upload } from 'lucide-react'
import { createWorld, db, deleteWorld, exportWorld, importWorld, isWorldFile, replaceWorld } from '../db'
import { openLinkedFile, syncSupported } from '../sync'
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
  const [needsName, setNeedsName] = useState(false)
  const navigate = useNavigate()
  const fileRef = useRef<HTMLInputElement>(null)
  const nameRef = useRef<HTMLInputElement>(null)

  const create = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) { setNeedsName(true); nameRef.current?.focus(); return }
    navigate(`/w/${await createWorld(name.trim())}`)
  }

  return (
    <div className="page-in min-h-full overflow-y-auto">
      <header className="safe-top relative isolate overflow-hidden border-b border-bronze">
        <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(90%_120%_at_80%_-10%,#3a2c18_0%,#1a150f_45%,#0f0d0b_100%)]" />
        <div className="mx-auto max-w-[1100px] px-6 pb-10 pt-12 sm:px-10 sm:pt-16">
          <div className="flex items-center gap-3">
            <img src="./favicon.svg" alt="" className="h-9 w-9" />
            <span className="display text-[1.6rem] text-gold">VVG</span>
          </div>
          <h1 className="display mt-6 max-w-[18ch] text-[clamp(2.5rem,6vw,4.25rem)] leading-[1.03] text-parch">Los mundos de tus campañas</h1>
          <p className="mt-3 max-w-[52ch] text-[1.2rem] text-parch-2">Personajes, lugares y secretos enlazados entre sí. Gratis, abierto y guardado en este equipo.</p>
          <form onSubmit={create} className="mt-8 flex max-w-2xl flex-wrap gap-2">
            <label htmlFor="new-world" className="sr-only">Nombre del nuevo mundo</label>
            <input id="new-world" ref={nameRef} value={name} aria-invalid={needsName} aria-describedby={needsName ? 'name-hint' : undefined}
              onChange={e => { setName(e.target.value); setNeedsName(false) }}
              placeholder="Nombre del nuevo mundo, p. ej. Las Marcas de Ceniza" className="field min-w-[240px] flex-1" />
            <button type="submit" className="btn btn-gold px-5"><Plus size={16} aria-hidden /> Crear mundo</button>
            <button type="button" onClick={() => fileRef.current?.click()} className="btn"><Upload size={15} aria-hidden /> Importar</button>
            {syncSupported && (
              <button type="button" title="Abrir un mundo sincronizado desde Dropbox, Drive… (lo vinculas en sus Ajustes)" className="btn" onClick={async () => {
                setError(null)
                try {
                  const r = await openLinkedFile()
                  if (r.result === 'kept') alert('La versión de este equipo es igual o más nueva que la del archivo; se queda la de aquí y se seguirá guardando en el archivo.')
                  navigate(`/w/${r.worldId}`)
                } catch (err) { if ((err as Error).name !== 'AbortError') setError('Ese archivo no es un mundo de VVG.') }
              }}><Cloud size={15} aria-hidden /> Abrir mundo vinculado</button>
            )}
          </form>
          {needsName && <p id="name-hint" className="mt-2 text-[15px] text-blood">Ponle un nombre al mundo para crearlo.</p>}
          {error && <p role="alert" className="mt-2 text-[15px] text-blood">{error}</p>}
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={async e => {
            const f = e.target.files?.[0]
            if (!f) return
            setError(null)
            try {
              const data = JSON.parse(await f.text())
              // Si ese mundo ya está aquí, ofrece actualizarlo en vez de duplicarlo
              const existing = isWorldFile(data) ? await db.worlds.get(data.world!.id) : undefined
              if (existing && confirm(`"${existing.name}" ya está en este equipo. ¿Sustituirlo por la versión del archivo? (Cancelar = importarlo como copia aparte)`))
                navigate(`/w/${await replaceWorld(data)}`)
              else navigate(`/w/${await importWorld(data)}`)
            }
            catch { setError(`"${f.name}" no es un mundo exportado de VVG. Exporta uno desde esta lista y vuelve a probar.`) }
            e.target.value = ''
          }} />
        </div>
      </header>

      <section className="mx-auto max-w-[1100px] px-6 py-10 sm:px-10" aria-labelledby="mine">
        <h2 id="mine" className="display mb-5 text-[1.75rem] text-parch">Tus mundos</h2>
        {worlds && worlds.length === 0 ? (
          <p className="rounded-lg border border-dashed border-bronze-2 px-6 py-12 text-center text-[18px] text-parch-2">
            Aún no hay ningún mundo. Ponle nombre arriba y empieza a llenarlo.
          </p>
        ) : (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {worlds?.map(w => (
              <li key={w.id} className="group relative overflow-hidden rounded-xl border border-bronze bg-night-2 transition-colors hover:border-gold-deep">
                <Link to={`/w/${w.id}`} className="block">
                  <div className="relative aspect-[16/10] overflow-hidden bg-night-3">
                    {w.cover
                      ? <img src={w.cover} alt="" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                      : <div className="grid h-full place-items-center bg-[radial-gradient(circle_at_60%_20%,#3a2c18,#18150f_70%)]"><span className="display text-[5rem] leading-none text-gold/50">{w.name.charAt(0)}</span></div>}
                    <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-night-2 via-transparent to-transparent" />
                  </div>
                  <div className="px-5 pb-5 pt-1">
                    <h3 className="display truncate text-[1.45rem] text-parch group-hover:text-gold-2">{w.name}</h3>
                    {w.description && <p className="mt-1 line-clamp-2 text-[15px] text-mute">{w.description}</p>}
                    <p className="mt-3 text-[13px] text-dim">{counts[w.id] ?? 0} entradas · {timeAgo(w.updatedAt)}</p>
                  </div>
                </Link>
                <div className="absolute right-3 top-3 flex gap-1.5 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
                  <button title="Exportar a JSON" aria-label={`Exportar ${w.name}`} onClick={async () => downloadJSON(`${w.name}.vvg.json`, await exportWorld(w.id))}
                    className="btn bg-night/80 px-2 py-1.5 backdrop-blur-sm"><Download size={15} /></button>
                  <button title="Borrar mundo" aria-label={`Borrar ${w.name}`} onClick={() => { if (confirm(`¿Borrar "${w.name}" con todas sus entradas? No se puede deshacer; exporta antes si quieres una copia.`)) deleteWorld(w.id) }}
                    className="btn bg-night/80 px-2 py-1.5 text-blood backdrop-blur-sm hover:border-blood/50"><Trash2 size={15} /></button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
