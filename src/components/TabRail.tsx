import { Link } from 'react-router-dom'
import { TYPE_META, TYPES } from '../db'
import type { Entry, EntryType } from '../types'

/**
 * El canto del manual: una pestaña por división, con la altura proporcional
 * a las entradas que tiene. La pestaña actual sobresale y continúa el cartón.
 */
export function TabRail({ worldId, entries, current, vertical = true }: {
  worldId: string; entries: Pick<Entry, 'type'>[]; current: EntryType | 'all'; vertical?: boolean
}) {
  const counts = Object.fromEntries(TYPES.map(t => [t, entries.filter(e => e.type === t).length])) as Record<EntryType, number>
  const total = entries.length
  const tabs: { key: EntryType | 'all'; label: string; color: string; on: string; n: number; to: string }[] = [
    { key: 'all', label: 'Todo', color: 'var(--color-sienna)', on: '#f4efe4', n: total, to: `/w/${worldId}` },
    ...TYPES.map(t => ({ key: t, label: TYPE_META[t].plural, color: TYPE_META[t].color, on: TYPE_META[t].onColor, n: counts[t], to: `/w/${worldId}/explore?type=${t}` })),
  ]

  if (!vertical) {
    return (
      <nav aria-label="Divisiones" className="flex gap-px overflow-x-auto bg-ink">
        {tabs.map(t => (
          <Link key={t.key} to={t.to} aria-current={t.key === current ? 'page' : undefined}
            className="cond flex shrink-0 items-center gap-2 px-3 py-2 text-[13px] font-semibold uppercase"
            style={{ background: t.color, color: t.on, boxShadow: t.key === current ? 'inset 0 -4px 0 #151310' : undefined }}>
            {t.label} <span className="font-mono text-[11px] font-normal">{t.n}</span>
          </Link>
        ))}
      </nav>
    )
  }

  // Alto mínimo para que se lea la etiqueta; el resto se reparte según extensión
  const weight = (n: number) => 1 + (total ? (n / total) * 6 : 0)
  return (
    <nav aria-label="Divisiones" className="flex h-full w-14 shrink-0 flex-col gap-[3px] bg-spine py-3 pr-2">
      {tabs.map(t => {
        const active = t.key === current
        return (
          <Link key={t.key} to={t.to} aria-current={active ? 'page' : undefined}
            title={`${t.label}: ${t.n} ${t.n === 1 ? 'entrada' : 'entradas'}`}
            className="tab group relative flex min-h-[88px] items-center justify-center rounded-r-[6px] border border-l-0 border-ink"
            style={{
              flexGrow: t.key === 'all' ? 0.9 : weight(t.n),
              background: t.color, color: t.on,
              width: active ? 'calc(100% + 10px)' : '100%',
              marginLeft: active ? -10 : 0,
              boxShadow: active ? 'none' : '1px 2px 4px rgb(0 0 0 / 0.35)',
            }}>
            <span className="cond flex items-center gap-2 whitespace-nowrap text-[13px] font-semibold uppercase tracking-[0.04em] [writing-mode:vertical-rl]">
              {t.label}
              <span className="font-mono text-[10px] font-normal">{t.n}</span>
            </span>
            {!active && <span className="absolute inset-0 rounded-r-[6px] group-hover:bg-white/15" />}
          </Link>
        )
      })}
    </nav>
  )
}
