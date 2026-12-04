import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Cloud, Download, FileArchive, FileDown, Link2, Link2Off, RefreshCw } from 'lucide-react'
import { db, exportWorld } from '../db'
import { DEFAULT_CALENDAR, calendarOf, formatDate } from '../calendar'
import { linkWorldToFile, resumeSync, syncState, syncSupported, unlink, pushIfLinked } from '../sync'
import { buildPlayerHTML } from '../playerExport'
import { buildMarkdownZip } from '../markdownExport'
import { downloadJSON, timeAgo } from '../util'
import type { World } from '../types'

export function WorldSettings() {
  const { worldId = '' } = useParams()
  const world = useLiveQuery(() => db.worlds.get(worldId), [worldId])
  return world ? <SettingsView key={worldId} world={world} /> : null
}

function SettingsView({ world }: { world: World }) {
  const cal = calendarOf(world)
  const [months, setMonths] = useState(cal.months.join('\n'))
  const [era, setEra] = useState(cal.era)
  const link = useLiveQuery(() => db.sync.get(world.id), [world.id])
  const [state, setState] = useState<'none' | 'granted' | 'prompt'>('none')
  const [msg, setMsg] = useState<string | null>(null)
  const counts = useLiveQuery(async () => {
    const all = await db.entries.where('worldId').equals(world.id).toArray()
    return { total: all.length, secret: all.filter(e => e.secret).length }
  }, [world.id])
  useEffect(() => { syncState(world.id).then(setState) }, [world.id, link])

  const saveCal = (m: string, e: string) => {
    const list = m.split('\n').map(x => x.trim()).filter(Boolean)
    db.worlds.update(world.id, { calendar: { months: list.length ? list : DEFAULT_CALENDAR.months, era: e.trim() } })
  }
  const run = async (f: () => Promise<unknown>, ok: string) => {
    setMsg(null)
    try { await f(); setMsg(ok) } catch (err) { if ((err as Error).name !== 'AbortError') setMsg(`No se pudo: ${(err as Error).message}`) }
  }
  const h2 = 'display text-[1.6rem] text-parch'

  return (
    <div className="mx-auto max-w-[820px] px-6 pb-16 pt-10 sm:px-10">
      <h1 className="display text-[clamp(2.25rem,5vw,3.5rem)] leading-none text-parch">Ajustes del mundo</h1>
      <div className="mt-6 gilt-rule" />

      <section className="mt-8" aria-labelledby="cal">
        <h2 id="cal" className={h2}>Calendario</h2>
        <p className="mt-1 text-[15px] text-mute">Los meses de tu mundo, uno por línea, y el nombre de la era. Se usan en la línea temporal y en las fechas de las entradas.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_14rem]">
          <label className="block">
            <span className="mb-1 block text-[13px] font-medium text-dim">Meses</span>
            <textarea value={months} rows={8} onChange={e => { setMonths(e.target.value); saveCal(e.target.value, era) }} className="field w-full font-sans" />
          </label>
          <div className="space-y-3">
            <label className="block">
              <span className="mb-1 block text-[13px] font-medium text-dim">Era (abreviatura)</span>
              <input value={era} placeholder="p. ej. DR, d. C." onChange={e => { setEra(e.target.value); saveCal(months, e.target.value) }} className="field w-full" />
            </label>
            <p className="text-[14px] text-dim">Ejemplo: <span className="text-parch-2">{formatDate({ year: 1203, month: Math.min(3, cal.months.length), day: 12 }, cal)}</span></p>
            <button className="btn btn-ghost text-[14px]" onClick={() => { setMonths(DEFAULT_CALENDAR.months.join('\n')); setEra(''); saveCal(DEFAULT_CALENDAR.months.join('\n'), '') }}>Volver al calendario normal</button>
          </div>
        </div>
      </section>

      <section className="mt-12" aria-labelledby="sync">
        <h2 id="sync" className={h2}>Sincronizar entre equipos</h2>
        <p className="mt-1 text-[15px] text-mute">
          Vincula el mundo a un archivo dentro de una carpeta de Dropbox, Google Drive, OneDrive o iCloud. VVG lo guarda solo cada vez que cambias algo; en el otro equipo, ábrelo con «Abrir mundo vinculado» desde la lista de mundos.
        </p>
        {!syncSupported ? (
          <p className="mt-4 rounded-lg border border-bronze bg-night-2 p-4 text-[15px] text-parch-2">Este navegador no permite guardar en un archivo de forma automática (funciona en Chrome, Edge y la app de Windows). Puedes usar «Exportar copia» e «Importar» para llevar el mundo de un equipo a otro.</p>
        ) : (
          <div className="mt-4 rounded-lg border border-bronze bg-night-2 p-4">
            {link ? (
              <>
                <p className="flex items-center gap-2 text-[16px] text-parch"><Cloud size={17} className="text-gold" aria-hidden /> Vinculado a <span className="text-gold-2">{link.handle.name}</span></p>
                <p className="mt-1 text-[14px] text-dim">Última copia guardada {timeAgo(link.savedAt)}.</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {state === 'prompt' && <button className="btn btn-gold" onClick={() => run(async () => { if (await resumeSync(world.id)) await pushIfLinked(world.id); setState(await syncState(world.id)) }, 'Sincronización reanudada.')}><RefreshCw size={15} aria-hidden /> Reanudar sincronización</button>}
                  {state === 'granted' && <button className="btn" onClick={() => run(() => pushIfLinked(world.id), 'Guardado en el archivo.')}><RefreshCw size={15} aria-hidden /> Guardar ahora</button>}
                  <button className="btn btn-ghost" onClick={() => run(() => unlink(world.id), 'Desvinculado. El archivo sigue donde estaba.')}><Link2Off size={15} aria-hidden /> Desvincular</button>
                </div>
                {state === 'prompt' && <p className="mt-2 text-[14px] text-dim">El navegador pide permiso de nuevo tras cerrarlo; pulsa «Reanudar» para seguir guardando.</p>}
              </>
            ) : (
              <button className="btn btn-gold" onClick={() => run(() => linkWorldToFile(world.id), 'Vinculado. A partir de ahora se guarda solo.')}><Link2 size={15} aria-hidden /> Vincular a un archivo…</button>
            )}
          </div>
        )}
      </section>

      <section className="mt-12" aria-labelledby="share">
        <h2 id="share" className={h2}>Compartir con los jugadores</h2>
        <p className="mt-1 text-[15px] text-mute">
          Crea una página web de solo lectura, en un único archivo, que puedes mandar a tus jugadores o subir donde quieras. No incluye las entradas marcadas como secretas{counts?.secret ? ` (${counts.secret} ahora)` : ''} ni los bloques «Solo para el máster».
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button className="btn btn-gold" onClick={() => run(async () => {
            const html = await buildPlayerHTML(world.id)
            const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }))
            Object.assign(document.createElement('a'), { href: url, download: `${world.name} (jugadores).html` }).click()
            URL.revokeObjectURL(url)
          }, 'Versión para jugadores descargada.')}><FileDown size={15} aria-hidden /> Exportar para jugadores</button>
          <button className="btn" onClick={() => run(async () => downloadJSON(`${world.name}.vvg.json`, await exportWorld(world.id)), 'Copia descargada.')}><Download size={15} aria-hidden /> Exportar copia completa (JSON)</button>
          <button className="btn" title="Un .zip con un archivo Markdown por entrada; se abre tal cual en Obsidian" onClick={() => run(async () => {
            const url = URL.createObjectURL(await buildMarkdownZip(world.id))
            Object.assign(document.createElement('a'), { href: url, download: `${world.name} (markdown).zip` }).click()
            URL.revokeObjectURL(url)
          }, 'Markdown descargado.')}><FileArchive size={15} aria-hidden /> Exportar a Markdown (.zip)</button>
        </div>
      </section>
      {msg && <p role="status" className="mt-6 rounded-md border border-gold-deep/60 bg-gold/10 px-4 py-2 text-[15px] text-gold-2">{msg}</p>}
    </div>
  )
}
