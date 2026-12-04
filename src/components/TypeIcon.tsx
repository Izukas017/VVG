import { BookOpen, CalendarDays, Gem, MapPin, User, Users } from 'lucide-react'
import { TYPE_META } from '../db'
import type { EntryType } from '../types'

const ICONS = { character: User, place: MapPin, thing: Gem, group: Users, event: CalendarDays, lore: BookOpen }

export function TypeIcon({ type, size = 16, className = '' }: { type: EntryType; size?: number; className?: string }) {
  const Icon = ICONS[type]
  return <Icon size={size} className={className} style={{ color: TYPE_META[type].color }} />
}
