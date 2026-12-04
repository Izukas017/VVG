import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { nanoid } from 'nanoid'
import { ChevronRight, Dices, Plus, RefreshCw, Shield, Swords, UserPlus, X } from 'lucide-react'
import { createEntry, db } from '../db'
import { abilityMod, firstNumber, roll, type Roll } from '../dice'
import { NAME_STYLES, makeName } from '../names'

type Combatant = { id: string; name: string; init: number; mod?: number; hp: number; maxHp: number; ac: string; note: string; entryId?: string }
type Combat = { list: Combatant[]; turn: number; round: number }

function useStored<T>(key: string, initial: T) {
  const [v, setV] = useState<T>(() => { try { const s = localStorage.getItem(key); return s ? JSON.parse(s) : initial } catch { return initial } })
  useEffect(() => { localStorage.setItem(key, JSON.stringify(v)) }, [key, v])
  return [v, setV] as const
}

export function Tools() {
  const { worldId = '' } = useParams()
  return (
    <div className="mx-auto max-w-[1180px] px-6 pb-16 pt-10 sm:px-10">
      <h1 className="display text-[clamp(2.25rem,5vw,3.5rem)] leading-none text-parch">Herramientas de mesa</h1>
      <p className="mt-2 text-[15px] text-dim">Para tener a mano durante la partida. El combate se guarda en este equipo hasta que lo limpies.</p>
      <div className="mt-6 gilt-rule" />
      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_22rem]">
        <Initiative worldId={worldId} />
        <div className="space-y-10">
          <DiceRoller worldId={worldId} />
          <NameGenerator worldId={worldId} />
        </div>
      </div>
    </div>
  )
}

const h2 = 'display flex items-center gap-2 text-[1.5rem] text-parch'

function DiceRoller({ worldId }: { worldId: string }) {
  const [expr, setExpr] = useState('1d20')
  const [log, setLog] = useStored<Roll[]>(`vvg-dice-${worldId}`, [])
  const [bad, setBad] = useState(false)
  const go = (e: string) => { const r = roll(e); setBad(!r); if (r) { setExpr(e); setLog(l => [r, ...l].slice(0, 30)) } }
  return (
    <section aria-labelledby="dice">
      <h2 id="dice" className={h2}><Dices size={19} className="text-gold" aria-hidden /> Dados</h2>
      <form className="mt-3 flex gap-2" onSubmit={e => { e.preventDefault(); go(expr) }}>
        <input aria-label="Tirada" value={expr} onChange={e => { setExpr(e.target.value); setBad(false) }} aria-invalid={bad}
          placeholder="2d6+3, 4d6kh3…" className="field min-w-0 flex-1 font-mono" />
        <button className="btn btn-gold">Tirar</button>
      </form>
      {bad && <p className="mt-1 text-[14px] text-blood">No entiendo esa tirada. Prueba con algo como 2d6+3 o 1d20-1.</p>}
      <div className="mt-2 flex flex-wrap gap-1.5">
        {['d4', 'd6', 'd8', 'd10', 'd12', 'd20', 'd100'].map(d => <button key={d} className="btn px-2.5 py-1 text-[14px]" onClick={() => go(`1${d}`)}>{d}</button>)}
        <button className="btn px-2.5 py-1 text-[14px]" title="Ventaja: 2d20, el más alto" onClick={() => go('2d20kh1')}>Ventaja</button>
        <button className="btn px-2.5 py-1 text-[14px]" title="Desventaja: 2d20, el más bajo" onClick={() => go('2d20kl1')}>Desventaja</button>
      </div>
      {log.length > 0 && (
        <ol className="mt-3 max-h-64 space-y-1 overflow-y-auto" aria-live="polite">
          {log.map((r, i) => (
            <li key={i} className={`flex items-baseline gap-3 rounded-md px-3 py-1.5 ${i === 0 ? 'bg-night-2' : ''}`}>
              <span className={`display tabular-nums ${i === 0 ? 'text-[1.8rem] text-gold' : 'text-[1.1rem] text-parch-2'}`}>{r.total}</span>
              <span className="min-w-0 flex-1 truncate text-[13px] text-dim" title={r.detail}>{r.expr} · {r.detail}</span>
            </li>
          ))}
        </ol>
      )}
      {log.length > 0 && <button className="mt-1 text-[13px] text-dim hover:text-parch" onClick={() => setLog([])}>Borrar historial</button>}
    </section>
  )
}

function NameGenerator({ worldId }: { worldId: string }) {
  const navigate = useNavigate()
  const [style, setStyle] = useState('human')
  const [names, setNames] = useState<string[]>(() => Array.from({ length: 6 }, () => makeName('human')))
  const regen = (s = style) => setNames(Array.from({ length: 6 }, () => makeName(s)))
  const create = async (n: string) => {
    const type = style === 'place' || style === 'tavern' ? 'place' : 'character'
    navigate(`/w/${worldId}/e/${await createEntry(worldId, { title: n, type })}`)
  }
  return (
    <section aria-labelledby="names">
      <h2 id="names" className={h2}><UserPlus size={19} className="text-gold" aria-hidden /> Nombres</h2>
      <div className="mt-3 flex gap-2">
        <select aria-label="Estilo" value={style} onChange={e => { setStyle(e.target.value); regen(e.target.value) }} className="field min-w-0 flex-1 py-1.5">
          {Object.entries(NAME_STYLES).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
        </select>
        <button className="btn" onClick={() => regen()}><RefreshCw size={15} aria-hidden /> Otros</button>
      </div>
      <ul className="mt-2 grid grid-cols-2 gap-1">
        {names.map((n, i) => (
          <li key={i} className="group flex items-center rounded-md hover:bg-night-2">
            <span className="min-w-0 flex-1 truncate px-2.5 py-1.5 text-[16px] text-parch">{n}</span>
            <button title={`Crear entrada "${n}"`} aria-label={`Crear entrada ${n}`} onClick={() => create(n)}
              className="p-1.5 text-dim opacity-0 hover:text-gold group-hover:opacity-100 focus-visible:opacity-100"><Plus size={15} /></button>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Initiative({ worldId }: { worldId: string }) {
  const [c, setC] = useStored<Combat>(`vvg-combat-${worldId}`, { list: [], turn: 0, round: 1 })
  const withStats = useLiveQuery(() => db.entries.where('worldId').equals(worldId).filter(e => !!e.statblock).toArray(), [worldId]) ?? []
  const [name, setName] = useState('')
  const [bonus, setBonus] = useState('0')
  const sorted = [...c.list].sort((a, b) => b.init - a.init)
  const current = sorted[c.turn % Math.max(sorted.length, 1)]
  const upd = (id: string, p: Partial<Combatant>) => setC(s => ({ ...s, list: s.list.map(x => x.id === id ? { ...x, ...p } : x) }))
  const add = (x: Omit<Combatant, 'id'>) => setC(s => ({ ...s, list: [...s.list, { ...x, id: nanoid(6) }] }))
  const addFromEntry = (id: string) => {
    const e = withStats.find(x => x.id === id)
    if (!e?.statblock) return
    const sb = e.statblock, count = c.list.filter(x => x.entryId === id).length
    const hp = firstNumber(sb.hp)
    add({ name: count ? `${e.title} ${count + 1}` : e.title, init: roll('1d20')!.total + abilityMod(sb.abilities[1]), mod: abilityMod(sb.abilities[1]), hp, maxHp: hp, ac: sb.ac, note: '', entryId: id })
  }
  const next = () => setC(s => {
    const n = s.list.length; if (!n) return s
    const t = s.turn + 1
    return { ...s, turn: t % n, round: t >= n ? s.round + 1 : s.round }
  })
  const ctl = 'w-full rounded bg-transparent px-1 py-0.5 text-center tabular-nums outline-none focus:bg-night-3'

  return (
    <section aria-labelledby="init">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="init" className={h2}><Swords size={19} className="text-gold" aria-hidden /> Combate</h2>
        {c.list.length > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-[15px] text-dim">Ronda <span className="display text-[1.3rem] text-gold">{c.round}</span></span>
            <button className="btn btn-gold py-1" onClick={next}>Siguiente turno <ChevronRight size={15} aria-hidden /></button>
            <button className="btn btn-ghost py-1" onClick={() => { if (confirm('¿Terminar el combate y vaciar la lista?')) setC({ list: [], turn: 0, round: 1 }) }}>Terminar</button>
          </div>
        )}
      </div>
      <form className="mt-3 flex flex-wrap gap-2" onSubmit={e => {
        e.preventDefault(); if (!name.trim()) return
        add({ name: name.trim(), init: roll('1d20')!.total + (parseInt(bonus) || 0), mod: parseInt(bonus) || 0, hp: 0, maxHp: 0, ac: '', note: '' })
        setName('')
      }}>
        <input aria-label="Nombre" value={name} onChange={e => setName(e.target.value)} placeholder="Personaje jugador o enemigo" className="field min-w-[12rem] flex-1" />
        <label className="flex items-center gap-1.5 text-[14px] text-dim">Mod.
          <input aria-label="Modificador de iniciativa" value={bonus} onChange={e => setBonus(e.target.value)} className="field w-16 text-center" /></label>
        <button className="btn"><Plus size={15} aria-hidden /> Añadir</button>
        {withStats.length > 0 && (
          <select aria-label="Añadir criatura con estadísticas" value="" onChange={e => addFromEntry(e.target.value)} className="field py-1.5">
            <option value="">+ Criatura del mundo…</option>
            {withStats.map(e => <option key={e.id} value={e.id}>{e.title}</option>)}
          </select>
        )}
      </form>
      {sorted.length === 0 ? (
        <p className="mt-4 rounded-lg border border-dashed border-bronze-2 px-6 py-10 text-center text-[16px] text-parch-2">
          Añade a los jugadores y a los enemigos. Las criaturas con bloque de estadísticas traen sus PG, CA e iniciativa tirada.
        </p>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-lg border border-bronze">
          <table className="w-full min-w-[560px] border-collapse text-left text-[15px]">
            <thead className="border-b border-bronze bg-night-2 text-[13px] text-dim">
              <tr><th className="w-16 py-2 pl-3 font-medium">Inic.</th><th className="py-2 font-medium">Nombre</th><th className="w-36 py-2 text-center font-medium">PG</th><th className="w-14 py-2 text-center font-medium"><Shield size={14} className="mx-auto" aria-label="CA" /></th><th className="py-2 font-medium">Estado</th><th className="w-8" /></tr>
            </thead>
            <tbody>
              {sorted.map(x => {
                const active = x.id === current?.id
                const down = x.maxHp > 0 && x.hp <= 0
                return (
                  <tr key={x.id} aria-current={active ? 'step' : undefined} className={`border-b border-bronze/60 last:border-0 ${active ? 'bg-gold/10' : ''} ${down ? 'opacity-50' : ''}`}>
                    <td className="py-1.5 pl-3"><input aria-label={`Iniciativa de ${x.name}`} type="number" value={x.init} onChange={e => upd(x.id, { init: +e.target.value })} className={`${ctl} display text-[1.15rem] ${active ? 'text-gold' : 'text-parch'}`} /></td>
                    <td className="py-1.5">
                      {x.entryId ? <Link to={`/w/${worldId}/e/${x.entryId}`} className={`hover:text-gold-2 ${active ? 'text-gold-2' : 'text-parch'}`}>{x.name}</Link> : <span className={active ? 'text-gold-2' : 'text-parch'}>{x.name}</span>}
                      {down && <span className="ml-2 text-[13px] text-blood">fuera de combate</span>}
                    </td>
                    <td className="py-1.5">
                      <div className="flex items-center justify-center gap-1">
                        <button aria-label={`Daño a ${x.name}`} className="rounded px-1.5 text-blood hover:bg-night-3" onClick={() => { const n = parseInt(prompt(`Daño a ${x.name}`) ?? ''); if (n) upd(x.id, { hp: x.hp - n }) }}>−</button>
                        <input aria-label={`PG de ${x.name}`} type="number" value={x.hp} onChange={e => upd(x.id, { hp: +e.target.value })} className={`${ctl} w-12`} />
                        <span className="text-dim">/{x.maxHp || '–'}</span>
                        <button aria-label={`Curar a ${x.name}`} className="rounded px-1.5 text-gold-2 hover:bg-night-3" onClick={() => { const n = parseInt(prompt(`Curación a ${x.name}`) ?? ''); if (n) upd(x.id, { hp: x.maxHp ? Math.min(x.maxHp, x.hp + n) : x.hp + n }) }}>+</button>
                      </div>
                    </td>
                    <td className="py-1.5"><input aria-label={`CA de ${x.name}`} value={x.ac} onChange={e => upd(x.id, { ac: e.target.value })} className={ctl} /></td>
                    <td className="py-1.5"><input aria-label={`Estado de ${x.name}`} value={x.note} placeholder="—" onChange={e => upd(x.id, { note: e.target.value })} className="w-full rounded bg-transparent px-1 py-0.5 text-[14px] text-mute outline-none focus:bg-night-3" /></td>
                    <td className="pr-2"><button aria-label={`Quitar ${x.name}`} onClick={() => setC(s => ({ ...s, list: s.list.filter(y => y.id !== x.id), turn: 0 }))} className="p-1 text-dim hover:text-blood"><X size={14} /></button></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      {sorted.length > 0 && <button className="mt-2 flex items-center gap-1 text-[13px] text-dim hover:text-parch" onClick={() => setC(s => ({ ...s, list: s.list.map(x => ({ ...x, init: roll('1d20')!.total + (x.mod ?? 0) })), turn: 0, round: 1 }))}><RefreshCw size={12} aria-hidden />Volver a tirar las iniciativas</button>}
    </section>
  )
}
