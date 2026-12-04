import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, X } from 'lucide-react'
import { updateEntry } from '../db'
import { KIND_LIST, RELATION_KINDS, newRelation, relationsOf, type RelationKind } from '../relations'
import type { Entry } from '../types'
import { TypeIcon } from './TypeIcon'

export function RelationsPanel({ entry, all }: { entry: Entry; all: Entry[] }) {
  const rels = relationsOf(entry, all)
  const [adding, setAdding] = useState(false)
  const [kind, setKind] = useState<RelationKind>(entry.type === 'character' ? 'ally' : 'located')
  const [target, setTarget] = useState('')
  const candidates = all.filter(e => e.id !== entry.id).sort((a, b) => a.title.localeCompare(b.title))

  const add = () => {
    if (!target) return
    updateEntry(entry.id, { relations: [...(entry.relations ?? []), newRelation(kind, target)] })
    setTarget(''); setAdding(false)
  }
  const remove = (from: Entry, id: string) =>
    updateEntry(from.id, { relations: (from.relations ?? []).filter(r => r.id !== id) })

  // Agrupa por etiqueta para leerlo como "Aliado de: A, B"
  const groups = new Map<string, typeof rels>()
  for (const r of rels) groups.set(r.label, [...(groups.get(r.label) ?? []), r])
  const ctl = 'w-full rounded-md border border-bronze-2 bg-night-3 px-2 py-1.5 text-[15px] text-parch outline-none focus:border-gold'

  return (
    <section aria-labelledby="rels">
      <div className="flex items-baseline justify-between">
        <h2 id="rels" className="display text-[1.3rem] text-parch">Relaciones</h2>
        {!adding && <button onClick={() => setAdding(true)} className="flex items-center gap-1 text-[14px] text-gold-2 hover:text-gold"><Plus size={14} aria-hidden /> Añadir</button>}
      </div>
      <div className="mt-2 gilt-rule opacity-60" />
      {adding && (
        <div className="mt-3 space-y-2 rounded-lg border border-bronze bg-night-2 p-3">
          <label className="block">
            <span className="mb-1 block text-[13px] text-dim">{entry.title || 'Esta entrada'} es…</span>
            <select value={kind} onChange={e => setKind(e.target.value as RelationKind)} className={ctl}>
              {KIND_LIST.map(k => <option key={k} value={k}>{RELATION_KINDS[k].label.toLowerCase()}</option>)}
            </select>
          </label>
          <select aria-label="Entrada relacionada" value={target} onChange={e => setTarget(e.target.value)} className={ctl}>
            <option value="">Elige una entrada…</option>
            {candidates.map(c => <option key={c.id} value={c.id}>{c.title || 'Sin título'}</option>)}
          </select>
          <div className="flex gap-1.5">
            <button onClick={add} disabled={!target} className="btn btn-gold flex-1 py-1 text-[14px] disabled:opacity-50">Añadir relación</button>
            <button onClick={() => setAdding(false)} className="btn btn-ghost py-1 text-[14px]">Cancelar</button>
          </div>
        </div>
      )}
      {rels.length === 0 && !adding
        ? <p className="mt-3 text-[15px] italic text-dim">Sin relaciones. Añade familia, aliados, dónde vive o a qué grupo pertenece.</p>
        : <dl className="mt-2 space-y-2">
            {[...groups].map(([label, list]) => (
              <div key={label}>
                <dt className="px-2 text-[13px] font-medium text-dim">{label}</dt>
                {list.map(r => (
                  <dd key={r.rel.id + (r.own ? 'o' : 'i')} className="group flex items-center">
                    <Link to={`/w/${entry.worldId}/e/${r.other.id}`} className="flex min-w-0 flex-1 items-center gap-2.5 rounded-md px-2 py-1.5 text-[15px] text-parch-2 hover:bg-night-2 hover:text-gold-2">
                      <TypeIcon type={r.other.type} size={15} className="text-gold/70" />
                      <span className="truncate">{r.other.title || 'Sin título'}</span>
                    </Link>
                    <button aria-label={`Quitar relación con ${r.other.title}`} onClick={() => remove(r.from, r.rel.id)}
                      className="p-1 text-dim opacity-0 hover:text-blood group-hover:opacity-100 focus-visible:opacity-100"><X size={13} /></button>
                  </dd>
                ))}
              </div>
            ))}
          </dl>}
    </section>
  )
}
