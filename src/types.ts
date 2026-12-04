import type { JSONContent } from '@tiptap/react'

export type EntryType = 'character' | 'place' | 'thing' | 'group' | 'event' | 'lore' | 'map'

export interface World {
  id: string
  name: string
  description: string
  color: string
  cover?: string | null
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
  createdAt: number
  updatedAt: number
}
