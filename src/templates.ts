import type { JSONContent } from '@tiptap/react'
import type { EntryType, StatBlock, Template } from './types'

const h2 = (t: string): JSONContent => ({ type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: t }] })
const p = (): JSONContent => ({ type: 'paragraph' })
const doc = (...sections: string[]): JSONContent => ({ type: 'doc', content: sections.flatMap(s => [h2(s), p()]) })
const secret = (): JSONContent => ({ type: 'secret', content: [p()] })

export const EMPTY_STATBLOCK: StatBlock = {
  size: 'Mediano', kind: 'humanoide', alignment: 'neutral',
  ac: '12', hp: '11 (2d8 + 2)', speed: '9 m',
  abilities: [10, 10, 10, 10, 10, 10],
  saves: '', skills: '', senses: 'Percepción pasiva 10', languages: 'Común', cr: '1/4 (50 PX)',
  traits: '', actions: '', reactions: '',
}

/** Campos por defecto de la ficha según el tipo. */
export const DEFAULT_FIELDS: Record<EntryType, string[]> = {
  character: ['Raza', 'Edad', 'Afiliación', 'Ubicación'],
  place: ['Tipo', 'Región', 'Población', 'Gobernante'],
  thing: ['Tipo', 'Origen', 'Propietario'],
  group: ['Tipo', 'Líder', 'Sede', 'Fundación'],
  event: ['Lugar', 'Resultado'],
  lore: ['Categoría'],
  map: ['Región', 'Escala'],
  session: ['Número', 'Fecha real', 'Jugadores'],
}

/** Plantillas que vienen con VVG. Las del mundo se guardan en world.templates. */
export const BUILTIN_TEMPLATES: Template[] = [
  { id: 'b-npc', name: 'PNJ', type: 'character', fields: ['Raza', 'Edad', 'Ocupación', 'Ubicación', 'Actitud'],
    content: { type: 'doc', content: [h2('Aspecto'), p(), h2('Personalidad'), p(), h2('Qué quiere'), p(), h2('Ganchos'), p(), secret()] } },
  { id: 'b-creature', name: 'Criatura con estadísticas (5e)', type: 'character', fields: ['Tipo', 'Hábitat'], statblock: true,
    content: doc('Descripción', 'Tácticas') },
  { id: 'b-city', name: 'Ciudad', type: 'place', fields: ['Tipo', 'Región', 'Población', 'Gobernante', 'Defensas'],
    content: doc('Primera impresión', 'Barrios', 'Lugares de interés', 'Rumores') },
  { id: 'b-dungeon', name: 'Mazmorra', type: 'place', fields: ['Nivel recomendado', 'Región', 'Peligro'],
    content: doc('Historia', 'Salas', 'Tesoro', 'Trampas') },
  { id: 'b-faction', name: 'Facción', type: 'group', fields: ['Tipo', 'Líder', 'Sede', 'Símbolo'],
    content: doc('Objetivos', 'Recursos', 'Aliados y rivales', 'Rangos') },
  { id: 'b-god', name: 'Deidad', type: 'lore', fields: ['Dominio', 'Alineamiento', 'Símbolo', 'Seguidores'],
    content: doc('Mito', 'Culto', 'Mandamientos') },
  { id: 'b-item', name: 'Objeto mágico', type: 'thing', fields: ['Rareza', 'Requiere sintonía', 'Tipo'],
    content: doc('Descripción', 'Propiedades', 'Historia') },
  { id: 'b-session', name: 'Sesión de juego', type: 'session', fields: ['Número', 'Fecha real', 'Jugadores'],
    content: doc('Resumen', 'Momentos clave', 'Botín y PX', 'Cabos sueltos', 'Para la próxima') },
  { id: 'b-event', name: 'Suceso histórico', type: 'event', fields: ['Lugar', 'Bandos', 'Resultado'],
    content: doc('Antecedentes', 'Qué pasó', 'Consecuencias') },
]
