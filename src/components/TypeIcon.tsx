import { BookOpen, CalendarDays, Dices, Gem, Map as MapIcon, MapPin, User, Users } from 'lucide-react'
import type { EntryType } from '../types'

const ICONS = { character: User, place: MapPin, thing: Gem, group: Users, event: CalendarDays, lore: BookOpen, map: MapIcon, session: Dices }

/** Los tipos se distinguen por su icono, no por el color. */
export function TypeIcon({ type, size = 16, className = '' }: { type: EntryType; size?: number; className?: string }) {
  const Icon = ICONS[type]
  return <Icon size={size} strokeWidth={1.6} className={`shrink-0 ${className}`} aria-hidden />
}
