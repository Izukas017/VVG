import { nanoid } from 'nanoid'
import type { Entry, Relation } from './types'

/**
 * Tipos de relación. `label` se lee desde la entrada que la crea ("X es <label> Y")
 * e `inverse` desde la otra punta. `family` marca las que forman el árbol genealógico.
 */
export const RELATION_KINDS = {
  parent: { label: 'Progenitor de', inverse: 'Hijo o hija de', family: true },
  spouse: { label: 'Pareja de', inverse: 'Pareja de', family: true },
  sibling: { label: 'Hermano o hermana de', inverse: 'Hermano o hermana de', family: true },
  ally: { label: 'Aliado de', inverse: 'Aliado de', family: false },
  enemy: { label: 'Enemigo de', inverse: 'Enemigo de', family: false },
  member: { label: 'Miembro de', inverse: 'Tiene como miembro a', family: false },
  leads: { label: 'Lidera', inverse: 'Liderado por', family: false },
  lives: { label: 'Vive en', inverse: 'Hogar de', family: false },
  owns: { label: 'Posee', inverse: 'Pertenece a', family: false },
  located: { label: 'Está en', inverse: 'Contiene', family: false },
  serves: { label: 'Sirve a', inverse: 'Tiene a su servicio a', family: false },
  other: { label: 'Relacionado con', inverse: 'Relacionado con', family: false },
} as const

export type RelationKind = keyof typeof RELATION_KINDS
export const KIND_LIST = Object.keys(RELATION_KINDS) as RelationKind[]

export const kindMeta = (k: string) => RELATION_KINDS[k as RelationKind] ?? RELATION_KINDS.other

export const newRelation = (kind: RelationKind, target: string): Relation => ({ id: nanoid(8), kind, target })

/** Una relación vista desde una entrada concreta (propia o inversa). */
export interface RelView { rel: Relation; other: Entry; label: string; own: boolean; from: Entry }

/** Todas las relaciones que tocan a `entry`, en ambos sentidos. */
export function relationsOf(entry: Entry, all: Entry[]): RelView[] {
  const byId = new Map(all.map(e => [e.id, e]))
  const out: RelView[] = []
  for (const r of entry.relations ?? []) {
    const other = byId.get(r.target)
    if (other) out.push({ rel: r, other, label: kindMeta(r.kind).label, own: true, from: entry })
  }
  for (const e of all) {
    if (e.id === entry.id) continue
    for (const r of e.relations ?? []) {
      if (r.target === entry.id) out.push({ rel: r, other: e, label: kindMeta(r.kind).inverse, own: false, from: e })
    }
  }
  return out
}

/** Aristas de todo el mundo, sin duplicar. */
export function allRelations(all: Entry[]) {
  const ids = new Set(all.map(e => e.id))
  return all.flatMap(e => (e.relations ?? [])
    .filter(r => ids.has(r.target))
    .map(r => ({ from: e.id, to: r.target, kind: r.kind as string, id: r.id })))
}
