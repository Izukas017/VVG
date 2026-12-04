import { BookOpen, CalendarDays, Gem, MapPin, User, Users } from 'lucide-react'
import { TYPE_META } from '../db'
import type { EntryType } from '../types'

const ICONS = { character: User, place: MapPin, thing: Gem, group: Users, event: CalendarDays, lore: BookOpen }

/** Icono del tipo, en tinta (el color lo lleva la marca, no el trazo). */
export function TypeIcon({ type, size = 16, className = '' }: { type: EntryType; size?: number; className?: string }) {
  const Icon = ICONS[type]
  return <Icon size={size} strokeWidth={1.75} className={className} aria-hidden />
}

/** Cuadradito del color de la división, con filete de tinta. */
export function TypeMark({ type, size = 10, className = '' }: { type: EntryType; size?: number; className?: string }) {
  return (
    <span aria-hidden className={`inline-block shrink-0 border border-ink ${className}`}
      style={{ width: size, height: size, background: TYPE_META[type].color }} />
  )
}
