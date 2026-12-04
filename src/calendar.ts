import type { World, WorldCalendar, WorldDate } from './types'

export const DEFAULT_CALENDAR: WorldCalendar = {
  months: ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'],
  era: '',
}

export const calendarOf = (w: Pick<World, 'calendar'> | undefined | null) => w?.calendar ?? DEFAULT_CALENDAR

/** Valor numérico para ordenar: año, luego mes, luego día (los vacíos van primero). */
export function dateValue(d: WorldDate) {
  return d.year * 10000 + (d.month ?? 0) * 100 + (d.day ?? 0)
}

export function compareDates(a: WorldDate, b: WorldDate) {
  return dateValue(a) - dateValue(b)
}

/** "12 de Brumario de 1203 DR", "Brumario de 1203", "1203". */
export function formatDate(d: WorldDate | null | undefined, cal: WorldCalendar) {
  if (!d) return ''
  const era = cal.era ? ` ${cal.era}` : ''
  const year = d.year < 0 ? `${-d.year} a. ${cal.era || 'era'}` : `${d.year}${era}`
  const month = d.month ? cal.months[d.month - 1] ?? `Mes ${d.month}` : null
  if (month && d.day) return `${d.day} de ${month} de ${year}`
  if (month) return `${month} de ${year}`
  return year
}

export function formatRange(a: WorldDate | null | undefined, b: WorldDate | null | undefined, cal: WorldCalendar) {
  if (!a) return ''
  return b ? `${formatDate(a, cal)} – ${formatDate(b, cal)}` : formatDate(a, cal)
}
