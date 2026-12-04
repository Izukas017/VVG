import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { GitFork } from 'lucide-react'
import { db } from '../db'
import { calendarOf, formatDate } from '../calendar'
import type { Entry } from '../types'

const W = 176, H = 92, GX = 28, GY = 70

type Fam = { parents: Map<string, Set<string>>; children: Map<string, Set<string>>; spouses: Map<string, Set<string>>; siblings: Map<string, Set<string>> }

function familyOf(all: Entry[]): Fam {
  const f: Fam = { parents: new Map(), children: new Map(), spouses: new Map(), siblings: new Map() }
  const add = (m: Map<string, Set<string>>, a: string, b: string) => { if (!m.has(a)) m.set(a, new Set()); m.get(a)!.add(b) }
  const ids = new Set(all.map(e => e.id))
  for (const e of all) for (const r of e.relations ?? []) {
    if (!ids.has(r.target)) continue
    if (r.kind === 'parent') { add(f.children, e.id, r.target); add(f.parents, r.target, e.id) }
    if (r.kind === 'spouse') { add(f.spouses, e.id, r.target); add(f.spouses, r.target, e.id) }
    if (r.kind === 'sibling') { add(f.siblings, e.id, r.target); add(f.siblings, r.target, e.id) }
  }
  return f
}

/** Generación de cada pariente alcanzable desde la raíz (padres -1, hijos +1). */
function generations(root: string, f: Fam) {
  const gen = new Map<string, number>([[root, 0]])
  const queue = [root]
  while (queue.length && gen.size < 120) {
    const id = queue.shift()!, g = gen.get(id)!
    const visit = (set: Set<string> | undefined, d: number) => set?.forEach(o => {
      if (!gen.has(o) && Math.abs(g + d) <= 5) { gen.set(o, g + d); queue.push(o) }
    })
    visit(f.parents.get(id), -1); visit(f.children.get(id), 1)
    visit(f.spouses.get(id), 0); visit(f.siblings.get(id), 0)
  }
  return gen
}

function place(gen: Map<string, number>, f: Fam, byId: Map<string, Entry>) {
  const rows = new Map<number, string[]>()
  for (const [id, g] of gen) rows.set(g, [...(rows.get(g) ?? []), id])
  const levels = [...rows.keys()].sort((a, b) => a - b)
  const col = new Map<string, number>()
  for (const l of levels) rows.get(l)!.sort((a, b) => (byId.get(a)?.title ?? '').localeCompare(byId.get(b)?.title ?? '')).forEach((id, i) => col.set(id, i))
  // Baricentro: cada fila se ordena por la posición media de sus padres (o hijos, a la vuelta)
  for (let pass = 0; pass < 4; pass++) {
    const order = pass % 2 === 0 ? levels : [...levels].reverse()
    for (const l of order) {
      const row = rows.get(l)!
      const key = (id: string) => {
        const ref = [...(pass % 2 === 0 ? f.parents.get(id) ?? [] : f.children.get(id) ?? [])].filter(o => col.has(o) && gen.get(o) !== l)
        return ref.length ? ref.reduce((s, o) => s + col.get(o)!, 0) / ref.length : col.get(id)!
      }
      row.sort((a, b) => key(a) - key(b))
      // Las parejas, juntas
      for (let i = 0; i < row.length; i++) {
        const sp = [...(f.spouses.get(row[i]) ?? [])].find(s => row.indexOf(s) > i + 1)
        if (sp) { row.splice(row.indexOf(sp), 1); row.splice(i + 1, 0, sp) }
      }
      row.forEach((id, i) => col.set(id, i))
    }
  }
  const widest = Math.max(...[...rows.values()].map(r => r.length))
  const pos = new Map<string, { x: number; y: number }>()
  levels.forEach((l, li) => {
    const row = rows.get(l)!, offset = (widest - row.length) * (W + GX) / 2
    row.forEach((id, i) => pos.set(id, { x: offset + i * (W + GX), y: li * (H + GY) }))
  })
  return { pos, width: widest * (W + GX), height: levels.length * (H + GY) }
}

export function FamilyTree() {
  const { worldId = '', entryId } = useParams()
  const navigate = useNavigate()
  const all = useLiveQuery(() => db.entries.where('worldId').equals(worldId).toArray(), [worldId])
  const world = useLiveQuery(() => db.worlds.get(worldId), [worldId])
  if (!all) return null
  const f = familyOf(all)
  const inFamily = all.filter(e => f.parents.has(e.id) || f.children.has(e.id) || f.spouses.has(e.id) || f.siblings.has(e.id))
    .sort((a, b) => a.title.localeCompare(b.title))
  const root = entryId && all.some(e => e.id === entryId) ? entryId : inFamily[0]?.id
  const byId = new Map(all.map(e => [e.id, e]))
  const cal = calendarOf(world)

  const header = (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="display text-[clamp(2.25rem,5vw,3.5rem)] leading-none text-parch">Árbol genealógico</h1>
        <p className="mt-2 text-[15px] text-dim">Se forma con las relaciones «Progenitor de», «Pareja de» y «Hermano o hermana de».</p>
      </div>
      {inFamily.length > 0 && (
        <label className="flex items-center gap-2 text-[14px] text-dim">Centrado en
          <select value={root} onChange={e => navigate(`/w/${worldId}/family/${e.target.value}`)} className="field py-1.5">
            {inFamily.map(e => <option key={e.id} value={e.id}>{e.title || 'Sin título'}</option>)}
          </select>
        </label>
      )}
    </div>
  )

  if (!root || !inFamily.some(e => e.id === root)) return (
    <div className="mx-auto max-w-[1100px] px-6 pb-16 pt-10 sm:px-10">
      {header}
      <div className="mt-6 gilt-rule" />
      <div className="mt-8 rounded-lg border border-dashed border-bronze-2 px-6 py-12 text-center">
        <GitFork size={28} className="mx-auto mb-3 text-gold/70" aria-hidden />
        <p className="mx-auto max-w-[50ch] text-[17px] text-parch-2">Aún no hay familias. Abre un personaje y en «Relaciones» añade «Progenitor de», «Pareja de» o «Hermano o hermana de».</p>
      </div>
    </div>
  )

  const gen = generations(root, f)
  const { pos, width, height } = place(gen, f, byId)
  const center = (id: string) => { const p = pos.get(id)!; return { x: p.x + W / 2, y: p.y + H / 2 } }
  const lines: React.ReactNode[] = []
  for (const [child, ps] of f.parents) {
    if (!pos.has(child)) continue
    const c = pos.get(child)!
    const placed = [...ps].filter(p => pos.has(p))
    if (!placed.length) continue
    const midX = placed.reduce((s, p) => s + center(p).x, 0) / placed.length
    const top = Math.min(...placed.map(p => pos.get(p)!.y)) + H
    const yMid = c.y - GY / 2
    lines.push(<path key={`c${child}`} d={`M${midX} ${top} V${yMid} H${c.x + W / 2} V${c.y}`} fill="none" stroke="#8a6d35" strokeWidth={1.5} />)
  }
  const drawn = new Set<string>()
  for (const [a, ss] of f.spouses) for (const b of ss) {
    const k = [a, b].sort().join()
    if (drawn.has(k) || !pos.has(a) || !pos.has(b)) continue
    drawn.add(k)
    const A = center(a), B = center(b)
    lines.push(<g key={`s${k}`} stroke="#d6b16a" strokeWidth={1.2}><line x1={A.x} y1={A.y - 3} x2={B.x} y2={B.y - 3} /><line x1={A.x} y1={A.y + 3} x2={B.x} y2={B.y + 3} /></g>)
  }

  return (
    <div className="px-6 pb-16 pt-10 sm:px-10">
      <div className="mx-auto max-w-[1100px]">{header}<div className="mt-6 gilt-rule" /></div>
      <div className="mt-8 overflow-auto">
        <div className="relative mx-auto" style={{ width, height }}>
          <svg aria-hidden className="absolute inset-0" width={width} height={height}>{lines}</svg>
          {[...pos].map(([id, p]) => {
            const e = byId.get(id)!
            const life = e.date ? [formatDate(e.date, cal), e.endDate && formatDate(e.endDate, cal)].filter(Boolean).join(' – ') : ''
            return (
              <Link key={id} to={`/w/${worldId}/e/${id}`} style={{ left: p.x, top: p.y, width: W, height: H }}
                className={`absolute flex items-center gap-2.5 rounded-lg border bg-night-2 p-2 transition-colors hover:border-gold ${id === root ? 'border-gold shadow-[0_0_0_3px_rgb(214_177_106/0.15)]' : 'border-bronze-2'}`}>
                <span className="h-14 w-11 shrink-0 overflow-hidden rounded border border-bronze bg-night-3">
                  {e.image ? <img src={e.image} alt="" className="h-full w-full object-cover" /> : <span className="display grid h-full place-items-center text-[20px] text-gold/60">{e.title.charAt(0)}</span>}
                </span>
                <span className="min-w-0">
                  <span className="display line-clamp-2 text-[15px] leading-tight text-parch">{e.title || 'Sin título'}</span>
                  {life && <span className="mt-0.5 block truncate text-[12px] text-dim">{life}</span>}
                </span>
              </Link>
            )
          })}
        </div>
      </div>
    </div>
  )
}
