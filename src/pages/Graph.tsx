import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo, useRef, useState } from 'react'
import { createPinch } from '../gestures'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Network, X } from 'lucide-react'
import { db, TYPE_META, TYPES } from '../db'
import { allRelations, kindMeta } from '../relations'
import type { Entry, EntryType } from '../types'
import { TypeIcon } from '../components/TypeIcon'

type Edge = { a: string; b: string; kind: 'mention' | string }
type Pos = { x: number; y: number }

/** Disposición por fuerzas, calculada de una vez (los mundos tienen cientos de nodos, no miles). */
function layout(ids: string[], edges: Edge[]): Map<string, Pos> {
  const n = ids.length
  const P = ids.map((_, i) => {
    const a = i * 2.39996, r = 30 * Math.sqrt(i + 1) // espiral de girasol como punto de partida estable
    return { x: Math.cos(a) * r, y: Math.sin(a) * r, vx: 0, vy: 0 }
  })
  const idx = new Map(ids.map((id, i) => [id, i]))
  const E = edges.map(e => [idx.get(e.a)!, idx.get(e.b)!] as const)
  const iters = n > 300 ? 150 : 300
  for (let it = 0; it < iters; it++) {
    const t = 1 - it / iters
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const dx = P[i].x - P[j].x, dy = P[i].y - P[j].y
      const d2 = Math.max(dx * dx + dy * dy, 25), f = 2600 / d2
      const d = Math.sqrt(d2)
      P[i].vx += dx / d * f; P[i].vy += dy / d * f; P[j].vx -= dx / d * f; P[j].vy -= dy / d * f
    }
    for (const [i, j] of E) {
      const dx = P[j].x - P[i].x, dy = P[j].y - P[i].y, d = Math.max(Math.hypot(dx, dy), 1)
      const f = (d - 110) * 0.04
      P[i].vx += dx / d * f; P[i].vy += dy / d * f; P[j].vx -= dx / d * f; P[j].vy -= dy / d * f
    }
    for (const p of P) {
      p.vx -= p.x * 0.012; p.vy -= p.y * 0.012 // gravedad hacia el centro
      const s = Math.min(1, (12 * t + 1) / Math.max(Math.hypot(p.vx, p.vy), 1e-6))
      p.x += p.vx * s; p.y += p.vy * s; p.vx *= 0.5; p.vy *= 0.5
    }
  }
  return new Map(ids.map((id, i) => [id, { x: P[i].x, y: P[i].y }]))
}

export function Graph() {
  const { worldId = '' } = useParams()
  const [params, setParams] = useSearchParams()
  const focus = params.get('focus')
  const navigate = useNavigate()
  const entries = useLiveQuery(() => db.entries.where('worldId').equals(worldId).toArray(), [worldId])
  const [hiddenTypes, setHiddenTypes] = useState<Set<EntryType>>(new Set())
  const [showMentions, setShowMentions] = useState(true)
  const [hover, setHover] = useState<string | null>(null)
  const [view, setView] = useState({ x: 0, y: 0, k: 1 })
  const drag = useRef<{ x: number; y: number; vx: number; vy: number; u: number } | null>(null)
  const pinch = useRef(createPinch(f => setView(v => ({ ...v, k: Math.min(4, Math.max(0.3, v.k * f)) })))).current

  const { nodes, edges, pos } = useMemo(() => {
    const all = entries ?? []
    const ids = new Set(all.map(e => e.id))
    let E: Edge[] = allRelations(all).map(r => ({ a: r.from, b: r.to, kind: r.kind }))
    if (showMentions) {
      const seen = new Set(E.map(e => [e.a, e.b].sort().join()))
      for (const e of all) for (const l of e.links) {
        const k = [e.id, l].sort().join()
        if (ids.has(l) && l !== e.id && !seen.has(k)) { seen.add(k); E.push({ a: e.id, b: l, kind: 'mention' }) }
      }
    }
    let N: Entry[] = all.filter(e => !hiddenTypes.has(e.type))
    if (focus) {
      // Solo la entrada enfocada y lo que está a uno o dos pasos
      const near = new Set([focus])
      for (let step = 0; step < 2; step++) {
        const prev = new Set(near)
        for (const e of E) { if (prev.has(e.a)) near.add(e.b); if (prev.has(e.b)) near.add(e.a) }
      }
      N = N.filter(e => near.has(e.id))
    }
    const keep = new Set(N.map(e => e.id))
    E = E.filter(e => keep.has(e.a) && keep.has(e.b))
    return { nodes: N, edges: E, pos: layout(N.map(e => e.id), E) }
  }, [entries, hiddenTypes, showMentions, focus])

  if (!entries) return null
  const degree = new Map<string, number>()
  for (const e of edges) { degree.set(e.a, (degree.get(e.a) ?? 0) + 1); degree.set(e.b, (degree.get(e.b) ?? 0) + 1) }
  const neighbors = new Set(hover ? edges.flatMap(e => e.a === hover ? [e.b] : e.b === hover ? [e.a] : []) : [])
  const xs = [...pos.values()]
  // Caja mínima: con pocas entradas no queremos que el texto se dibuje enorme
  const bx0 = Math.min(0, ...xs.map(p => p.x)) - 80, bx1 = Math.max(0, ...xs.map(p => p.x)) + 80
  const by0 = Math.min(0, ...xs.map(p => p.y)) - 60, by1 = Math.max(0, ...xs.map(p => p.y)) + 60
  const narrow = typeof window !== 'undefined' && window.innerWidth < 640
  const padX = Math.max(0, (narrow ? 380 : 720) - (bx1 - bx0)) / 2, padY = Math.max(0, (narrow ? 520 : 460) - (by1 - by0)) / 2
  const minX = bx0 - padX, maxX = bx1 + padX, minY = by0 - padY, maxY = by1 + padY
  const focusEntry = focus ? entries.find(e => e.id === focus) : null

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-bronze px-6 py-4 sm:px-10">
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <h1 className="display text-[2.2rem] leading-none text-parch">Grafo</h1>
          <p className="text-[14px] text-dim">{nodes.length} entradas · {edges.length} conexiones. Arrastra para moverte, rueda para acercar, pulsa una entrada para abrirla.</p>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {focusEntry && (
            <button className="btn btn-gold py-1" onClick={() => setParams({})}>Alrededor de {focusEntry.title} <X size={14} aria-hidden /></button>
          )}
          <button className="btn py-1" aria-pressed={showMentions} onClick={() => setShowMentions(s => !s)}>Menciones @</button>
          <span className="mx-1 h-5 w-px bg-bronze" aria-hidden />
          {TYPES.filter(t => entries.some(e => e.type === t)).map(t => (
            <button key={t} className="btn py-1" aria-pressed={!hiddenTypes.has(t)}
              onClick={() => setHiddenTypes(h => { const n = new Set(h); if (n.has(t)) n.delete(t); else n.add(t); return n })}>
              <TypeIcon type={t} size={14} />{TYPE_META[t].plural}
            </button>
          ))}
        </div>
      </div>
      {nodes.length === 0 ? (
        <div className="m-10 rounded-lg border border-dashed border-bronze-2 px-6 py-12 text-center">
          <Network size={28} className="mx-auto mb-3 text-gold/70" aria-hidden />
          <p className="mx-auto max-w-[46ch] text-[17px] text-parch-2">No hay nada que dibujar. Crea entradas y conéctalas con @ o con «Relaciones».</p>
        </div>
      ) : (
        <svg role="img" aria-label="Grafo de entradas y sus conexiones" className="min-h-0 flex-1 cursor-grab touch-none select-none active:cursor-grabbing"
          viewBox={`${minX} ${minY} ${maxX - minX} ${maxY - minY}`}
          onWheel={e => { const k = Math.min(4, Math.max(0.3, view.k * (e.deltaY < 0 ? 1.12 : 1 / 1.12))); setView(v => ({ ...v, k })) }}
          onPointerDown={e => {
            pinch.down(e)
            // Unidades del viewBox por píxel de pantalla, para que el arrastre siga al ratón
            const r = e.currentTarget.getBoundingClientRect()
            const u = Math.max((maxX - minX) / r.width, (maxY - minY) / r.height)
            drag.current = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y, u }
          }}
          onPointerMove={e => { if (pinch.move(e)) { drag.current = null; return } const d = drag.current; if (d) setView(v => ({ ...v, x: d.vx + (e.clientX - d.x) * d.u / v.k, y: d.vy + (e.clientY - d.y) * d.u / v.k })) }}
          onPointerUp={e => { pinch.up(e); drag.current = null }} onPointerCancel={e => { pinch.up(e); drag.current = null }} onPointerLeave={e => { pinch.up(e); drag.current = null }}>
          <g transform={`scale(${view.k}) translate(${view.x} ${view.y})`}>
            {edges.map((e, i) => {
              const a = pos.get(e.a)!, b = pos.get(e.b)!
              const lit = hover && (e.a === hover || e.b === hover)
              const rel = e.kind !== 'mention'
              return (
                <g key={i}>
                  <line x1={a.x} y1={a.y} x2={b.x} y2={b.y}
                    stroke={rel ? '#8a6d35' : '#4a4033'} strokeWidth={lit ? 2.2 : rel ? 1.5 : 1}
                    strokeDasharray={rel ? undefined : '3 4'} opacity={hover && !lit ? 0.15 : 0.9} />
                  {lit && rel && <text x={(a.x + b.x) / 2} y={(a.y + b.y) / 2 - 4} textAnchor="middle" fontSize={11} fill="#e8c987" className="pointer-events-none">{kindMeta(e.kind).label}</text>}
                </g>
              )
            })}
            {nodes.map(n => {
              const p = pos.get(n.id)!, r = 7 + Math.min(10, (degree.get(n.id) ?? 0) * 1.5)
              const dim = hover && hover !== n.id && !neighbors.has(n.id)
              return (
                <g key={n.id} transform={`translate(${p.x} ${p.y})`} opacity={dim ? 0.25 : 1} className="cursor-pointer"
                  onPointerDown={e => e.stopPropagation()}
                  onClick={() => navigate(`/w/${worldId}/e/${n.id}`)}
                  onMouseEnter={() => setHover(n.id)} onMouseLeave={() => setHover(null)}>
                  <circle r={r} fill={n.id === focus ? '#d6b16a' : '#211c15'} stroke={hover === n.id ? '#e8c987' : '#d6b16a'} strokeWidth={1.4} />
                  <text y={r + 14} textAnchor="middle" fontSize={13} fill={hover === n.id ? '#e8c987' : '#ece4d4'} style={{ paintOrder: 'stroke' }} stroke="#0f0d0b" strokeWidth={3}>
                    {n.title.length > 24 ? n.title.slice(0, 23) + '…' : n.title || 'Sin título'}
                  </text>
                  <title>{`${TYPE_META[n.type].label}: ${n.title}`}</title>
                </g>
              )
            })}
          </g>
        </svg>
      )}
      <p className="sr-only">Lista accesible: {nodes.map(n => n.title).join(', ')}. <Link to={`/w/${worldId}/explore`}>Ver en tabla</Link></p>
    </div>
  )
}
