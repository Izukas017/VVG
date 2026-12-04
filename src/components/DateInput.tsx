import type { WorldCalendar, WorldDate } from '../types'

/** Año + mes + día opcionales. Vacío el año = sin fecha. */
export function DateInput({ value, onChange, cal, label }: {
  value: WorldDate | null | undefined
  onChange: (d: WorldDate | null) => void
  cal: WorldCalendar
  label: string
}) {
  const set = (p: Partial<WorldDate>) => {
    const next = { year: value?.year ?? 0, month: value?.month ?? null, day: value?.day ?? null, ...p }
    onChange(next)
  }
  const ctl = 'rounded-md border border-bronze-2 bg-night-3 px-2 py-1 text-[15px] text-parch outline-none focus:border-gold'
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1 text-[13px] font-medium text-dim">{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        <input type="number" inputMode="numeric" aria-label={`${label}: día`} placeholder="Día" min={1} max={99}
          value={value?.day ?? ''} disabled={!value}
          onChange={e => set({ day: e.target.value ? +e.target.value : null })}
          className={`${ctl} w-[4.2rem] disabled:opacity-40`} />
        <select aria-label={`${label}: mes`} value={value?.month ?? ''} disabled={!value}
          onChange={e => set({ month: e.target.value ? +e.target.value : null })}
          className={`${ctl} min-w-0 flex-1 disabled:opacity-40`}>
          <option value="">Mes —</option>
          {cal.months.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
        </select>
        <input type="number" inputMode="numeric" aria-label={`${label}: año`} placeholder="Año"
          value={value ? value.year : ''}
          onChange={e => e.target.value === '' ? onChange(null) : set({ year: Math.trunc(+e.target.value) })}
          className={`${ctl} w-[5.5rem]`} />
      </div>
    </fieldset>
  )
}
