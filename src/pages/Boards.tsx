import { useLiveQuery } from 'dexie-react-hooks'
import { useRef, useState } from 'react'
import { createPinch } from '../gestures'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { nanoid } from 'nanoid'
import { ArrowRight, LayoutDashboard, Minus, Plus, StickyNote, Trash2, X } from 'lucide-react'
import { db } from '../db'
import type { Board, BoardItem } from '../types'
import { TypeIcon } from '../components/TypeIcon'
import { timeAgo } from '../util'

export function Boards() {
  const { worldId = '' } = useParams()
  const navigate = useNavigate()
  const boards = useLiveQuery(() => db.boards.where('worldId').equals(worldId).reverse().sortBy('updatedAt'), [worldId])
  if (!boards) return null
  const create = async () => {
    const id = nanoid(10)
    await db.boards.add({ id, worldId, name: `Tablero ${boards.length + 1}`, items: [], links: [], updatedAt: Date.now() })
    navigate(`/w/${worldId}/board/${id}`)
  }
  return (
    <div className="mx-auto max-w-[1100px] px-6 pb-16 pt-10 sm:px-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="display text-[clamp(2.25rem,5vw,3.5rem)] leading-none text-parch">Tableros</h1>
          <p className="mt-2 text-[15px] text-dim">Pizarras libres para planear tramas, intrigas o una sesión: coloca entradas y notas y únelas con flechas.</p>
        </div>
        <button onClick={create} className="btn btn-gold"><Plus size={16} aria-hidden /> Nuevo tablero</button>
      </div>
      <div className="mt-6 gilt-rule" />
      {boards.length === 0 ? (
        <div className="mt-8 rounded-lg border border-dashed border-bronze-2 px-6 py-12 text-center">
          <LayoutDashboard size={28} className="mx-auto mb-3 text-gold/70" aria-hidden />
          <p className="mx-auto max-w-[46ch] text-[17px] text-parch-2">Aún no hay tableros. Crea uno para la conspiración que tus jugadores todavía no han descubierto.</p>
        </div>
      ) : (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {boards.map(b => (
            <li key={b.id} className="group relative">
              <Link to={`/w/${worldId}/board/${b.id}`} className="block rounded-lg border border-bronze bg-night-2 p-4 transition-colors hover:border-gold-deep">
                <h2 className="display truncate text-[1.3rem] text-parch group-hover:text-gold-2">{b.name}</h2>
                <p className="mt-1 text-[13px] text-dim">{b.items.length} elementos · {b.links.length} flechas · {timeAgo(b.updatedAt)}</p>
              </Link>
              <button aria-label={`Borrar ${b.name}`} onClick={() => { if (confirm(`¿Borrar el tablero "${b.name}"? Las entradas no se tocan.`)) db.boards.delete(b.id) }}
                className="absolute right-3 top-3 rounded p-1 text-dim opacity-0 hover:text-blood group-hover:opacity-100 focus-visible:opacity-100"><Trash2 size={15} /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

const ITEM_H = 84

export function BoardPage() {
  const { worldId = '', boardId = '' } = useParams()
  const board = useLiveQuery(() => db.boards.get(boardId), [boardId])
  const entries = useLiveQuery(() => db.entries.where('worldId').equals(worldId).toArray(), [worldId]) ?? []
  if (board === undefined) return null
  if (!board) return <p className="p-10 text-parch-2">Este tablero no existe. <Link className="text-gold-2" to={`/w/${worldId}/boards`}>Ver tableros</Link></p>
  return <BoardCanvas key={board.id} board={board} entries={entries} worldId={worldId} />
}

function BoardCanvas({ board, entries, worldId }: { board: Board; entries: import('../types').Entry[]; worldId: string }) {
  const [view, setView] = useState({ x: 40, y: 40, k: 1 })
  const [items, setItems] = useState(board.items)
  const [linking, setLinking] = useState<string | null | false>(false) // false = no; null = elegir origen; id = origen elegido
  const [name, setName] = useState(board.name)
  const [picker, setPicker] = useState(false)
  const drag = useRef<{ id: string | null; sx: number; sy: number; ox: number; oy: number } | null>(null)
  const byId = new Map(entries.map(e => [e.id, e]))
  const pinch = useRef(createPinch(f => setView(v => ({ ...v, k: Math.min(2.5, Math.max(0.3, v.k * f)) })))).current

  const save = (p: Partial<Board>) => db.boards.update(board.id, { ...p, updatedAt: Date.now() })
  const commitItems = (next: BoardItem[]) => { setItems(next); save({ items: next }) }
  const center = () => ({ x: (-view.x + 360) / view.k, y: (-view.y + 220) / view.k })
  const addNote = (x = center().x, y = center().y) => commitItems([...items, { id: nanoid(8), kind: 'note', x, y, w: 200, text: '' }])
  const addEntry = (entryId: string) => { const c = center(); commitItems([...items, { id: nanoid(8), kind: 'entry', entryId, x: c.x, y: c.y, w: 220 }]); setPicker(false) }
  const remove = (id: string) => { const next = items.filter(i => i.id !== id); setItems(next); save({ items: next, links: board.links.filter(l => l.from !== id && l.to !== id) }) }
  const clickItem = (id: string) => {
    if (linking === false) return
    if (linking === null) { setLinking(id); return }
    if (linking !== id) save({ links: [...board.links, { id: nanoid(8), from: linking, to: id }] })
    setLinking(false)
  }
  const mid = (i: BoardItem) => ({ x: i.x + i.w / 2, y: i.y + ITEM_H / 2 })
  // Corta la flecha en el borde de la tarjeta destino
  const edge = (a: BoardItem, b: BoardItem) => {
    const A = mid(a), B = mid(b), dx = B.x - A.x, dy = B.y - A.y
    const t = Math.min(Math.abs((b.w / 2 + 6) / (dx || 1e-6)), Math.abs((ITEM_H / 2 + 6) / (dy || 1e-6)), 1)
    return { x1: A.x, y1: A.y, x2: B.x - dx * t, y2: B.y - dy * t }
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center gap-2 border-b border-bronze px-4 py-2.5 sm:px-6">
        <Link to={`/w/${worldId}/boards`} className="text-[14px] text-dim hover:text-parch">Tableros /</Link>
        <input aria-label="Nombre del tablero" value={name} onChange={e => { setName(e.target.value); save({ name: e.target.value }) }}
          className="display min-w-0 flex-1 bg-transparent text-[1.5rem] text-parch outline-none" />
        <div className="relative">
          <button className="btn py-1" onClick={() => setPicker(p => !p)}><Plus size={15} aria-hidden /> Entrada</button>
          {picker && (
            <div className="panel absolute right-0 top-10 z-20 max-h-80 w-64 overflow-y-auto rounded-lg p-1">
              {[...entries].sort((a, b) => a.title.localeCompare(b.title)).map(e => (
                <button key={e.id} onClick={() => addEntry(e.id)} className="flex w-full items-center gap-2 rounded px-2.5 py-1.5 text-left text-[15px] text-parch-2 hover:bg-night-3">
                  <TypeIcon type={e.type} size={14} className="text-gold/70" /><span className="truncate">{e.title || 'Sin título'}</span>
                </button>
              ))}
              {entries.length === 0 && <p className="px-3 py-2 text-[14px] italic text-dim">No hay entradas.</p>}
            </div>
          )}
        </div>
        <button className="btn py-1" onClick={() => addNote()}><StickyNote size={15} aria-hidden /> Nota</button>
        <button className="btn py-1" aria-pressed={linking !== false} onClick={() => setLinking(l => l === false ? null : false)}>
          <ArrowRight size={15} aria-hidden /> {linking === false ? 'Flecha' : linking === null ? 'Elige el origen…' : 'Elige el destino…'}
        </button>
        <span className="flex items-center">
          <button aria-label="Alejar" className="btn btn-ghost px-2 py-1" onClick={() => setView(v => ({ ...v, k: Math.max(0.3, v.k / 1.2) }))}><Minus size={15} /></button>
          <span className="w-12 text-center text-[13px] tabular-nums text-dim">{Math.round(view.k * 100)}%</span>
          <button aria-label="Acercar" className="btn btn-ghost px-2 py-1" onClick={() => setView(v => ({ ...v, k: Math.min(2.5, v.k * 1.2) }))}><Plus size={15} /></button>
        </span>
      </div>
      <div className="relative min-h-0 flex-1 cursor-grab touch-none overflow-hidden bg-[radial-gradient(circle,#2c261d_1px,transparent_1px)] [background-size:24px_24px] active:cursor-grabbing"
        onDoubleClick={e => { if (e.target === e.currentTarget) { const r = e.currentTarget.getBoundingClientRect(); addNote((e.clientX - r.left - view.x) / view.k - 100, (e.clientY - r.top - view.y) / view.k - 40) } }}
        onWheel={e => { const k = Math.min(2.5, Math.max(0.3, view.k * (e.deltaY < 0 ? 1.1 : 1 / 1.1))); setView(v => ({ ...v, k })) }}
        onPointerDownCapture={e => pinch.down(e)}
        onPointerUpCapture={e => pinch.up(e)} onPointerCancelCapture={e => pinch.up(e)}
        onPointerDown={e => { if (e.target === e.currentTarget) drag.current = { id: null, sx: e.clientX, sy: e.clientY, ox: view.x, oy: view.y } }}
        onPointerMove={e => {
          if (pinch.move(e)) { drag.current = null; return }
          const d = drag.current; if (!d) return
          if (d.id === null) setView(v => ({ ...v, x: d.ox + e.clientX - d.sx, y: d.oy + e.clientY - d.sy }))
          else setItems(list => list.map(i => i.id === d.id ? { ...i, x: d.ox + (e.clientX - d.sx) / view.k, y: d.oy + (e.clientY - d.sy) / view.k } : i))
        }}
        onPointerUp={() => { if (drag.current?.id) save({ items }); drag.current = null }}>
        {items.length === 0 && (
          <p className="pointer-events-none absolute inset-x-0 top-1/3 text-center text-[17px] text-dim">Añade entradas o notas arriba, o haz doble clic en el tablero para crear una nota.</p>
        )}
        <div className="absolute left-0 top-0 origin-top-left" style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})` }}>
          <svg className="pointer-events-none absolute left-0 top-0 overflow-visible" width={1} height={1} aria-hidden>
            <defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#d6b16a" /></marker></defs>
            {board.links.map(l => {
              const a = items.find(i => i.id === l.from), b = items.find(i => i.id === l.to)
              if (!a || !b) return null
              const g = edge(a, b)
              return <line key={l.id} {...g} stroke="#d6b16a" strokeWidth={1.6} markerEnd="url(#arrow)" />
            })}
          </svg>
          {board.links.map(l => {
            const a = items.find(i => i.id === l.from), b = items.find(i => i.id === l.to)
            if (!a || !b) return null
            const A = mid(a), B = mid(b)
            return (
              <button key={l.id} title="Quitar flecha" aria-label="Quitar flecha" onClick={() => save({ links: board.links.filter(x => x.id !== l.id) })}
                style={{ left: (A.x + B.x) / 2 - 9, top: (A.y + B.y) / 2 - 9 }}
                className="absolute grid h-[18px] w-[18px] place-items-center rounded-full border border-bronze-2 bg-night text-dim opacity-0 hover:text-blood hover:opacity-100 focus-visible:opacity-100"><X size={11} /></button>
            )
          })}
          {items.map(i => {
            const e = i.entryId ? byId.get(i.entryId) : undefined
            const chosen = linking === i.id
            return (
              <div key={i.id} style={{ left: i.x, top: i.y, width: i.w, minHeight: ITEM_H }}
                onPointerDown={ev => { if ((ev.target as HTMLElement).closest('textarea,button,a')) return; ev.stopPropagation(); if (linking === false) drag.current = { id: i.id, sx: ev.clientX, sy: ev.clientY, ox: i.x, oy: i.y } }}
                onClick={() => clickItem(i.id)}
                className={`group absolute rounded-lg border p-2.5 shadow-[0_10px_24px_-12px_rgb(0_0_0/0.8)] ${linking !== false ? 'cursor-crosshair' : 'cursor-move'} ${chosen ? 'border-gold ring-2 ring-gold/40' : i.kind === 'note' ? 'border-gold-deep/60 bg-[#2a2216]' : 'border-bronze-2 bg-night-2'}`}>
                <button aria-label="Quitar del tablero" onClick={() => remove(i.id)} className="absolute right-1 top-1 rounded p-0.5 text-dim opacity-0 hover:text-blood group-hover:opacity-100 focus-visible:opacity-100"><X size={13} /></button>
                {i.kind === 'note' ? (
                  <textarea aria-label="Nota" value={i.text ?? ''} placeholder="Escribe una nota…" rows={2}
                    onChange={ev => setItems(list => list.map(x => x.id === i.id ? { ...x, text: ev.target.value } : x))}
                    onBlur={() => save({ items })}
                    className="autosize w-full resize-none bg-transparent text-[15px] leading-snug text-parch outline-none placeholder:text-dim" />
                ) : e ? (
                  <div className="flex gap-2.5">
                    <span className="h-14 w-12 shrink-0 overflow-hidden rounded border border-bronze bg-night-3">
                      {e.image ? <img src={e.image} alt="" draggable={false} className="h-full w-full object-cover" /> : <span className="grid h-full place-items-center text-gold/60"><TypeIcon type={e.type} size={18} /></span>}
                    </span>
                    <span className="min-w-0">
                      <Link to={`/w/${worldId}/e/${e.id}`} className="display line-clamp-2 text-[16px] leading-tight text-parch hover:text-gold-2">{e.title || 'Sin título'}</Link>
                      {e.summary && <span className="mt-0.5 line-clamp-2 block text-[13px] text-mute">{e.summary}</span>}
                    </span>
                  </div>
                ) : <p className="text-[14px] italic text-dim">Entrada borrada</p>}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
