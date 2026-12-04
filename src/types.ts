import type { JSONContent } from '@tiptap/react'

export type EntryType = 'character' | 'place' | 'thing' | 'group' | 'event' | 'lore' | 'map' | 'session'

export interface World {
  id: string
  name: string
  description: string
  color: string
  cover?: string | null
  calendar?: WorldCalendar
  templates?: Template[]
  createdAt: number
  updatedAt: number
}

export interface Folder {
  id: string
  worldId: string
  parentId: string | null
  name: string
  order: number
}

/** Calendario propio del mundo: nombres de los meses y de la era. */
export interface WorldCalendar { months: string[]; era: string }

/** Fecha dentro del mundo. Mes y día son opcionales (1-based). */
export interface WorldDate { year: number; month?: number | null; day?: number | null }

/** Relación tipada entre dos entradas (ver RELATION_KINDS en relations.ts). */
export interface Relation { id: string; kind: string; target: string; note?: string }

/** Bloque de estadísticas estilo 5e (todo texto libre salvo las características). */
export interface StatBlock {
  size: string; kind: string; alignment: string
  ac: string; hp: string; speed: string
  abilities: [number, number, number, number, number, number]
  saves: string; skills: string; senses: string; languages: string; cr: string
  traits: string; actions: string; reactions: string
}

/** Plantilla de entrada: tipo, campos de la ficha y esqueleto del texto. */
export interface Template {
  id: string; name: string; type: EntryType
  fields: string[]; content: JSONContent | null; statblock?: boolean
}

export interface InfoField { key: string; value: string }

/** Chincheta sobre un mapa: posición relativa (0..1) y la entrada a la que apunta. */
export interface MapPin { id: string; x: number; y: number; entryId: string }

export interface Entry {
  id: string
  worldId: string
  folderId: string | null
  title: string
  type: EntryType
  summary: string
  image: string | null
  infobox: InfoField[]
  tags: string[]
  content: JSONContent | null
  links: string[] // ids de entradas mencionadas o con chincheta (para backlinks)
  mapId?: string | null // mapa de Gato MapMaker (solo tipo 'map')
  pins?: MapPin[]
  date?: WorldDate | null // posición en la línea temporal
  endDate?: WorldDate | null
  relations?: Relation[]
  pinned?: boolean // fijada en la barra lateral
  secret?: boolean // solo para el máster: no sale al exportar para jugadores
  statblock?: StatBlock | null
  createdAt: number
  updatedAt: number
}

/** Tablero libre: tarjetas de entradas y notas, unidas con flechas. */
export interface BoardItem { id: string; x: number; y: number; w: number; kind: 'entry' | 'note'; entryId?: string; text?: string }
export interface BoardLink { id: string; from: string; to: string; label?: string }
export interface Board { id: string; worldId: string; name: string; items: BoardItem[]; links: BoardLink[]; updatedAt: number }
