import { X } from 'lucide-react'
import type { StatBlock } from '../types'

const ABIL = ['FUE', 'DES', 'CON', 'INT', 'SAB', 'CAR']
const mod = (n: number) => { const m = Math.floor((n - 10) / 2); return m >= 0 ? `+${m}` : `${m}` }

/** Bloque de estadísticas editable en el sitio, con el estilo del libro de campaña. */
export function StatBlockCard({ sb, name, onChange, onRemove }: {
  sb: StatBlock; name: string; onChange: (sb: StatBlock) => void; onRemove: () => void
}) {
  const set = (p: Partial<StatBlock>) => onChange({ ...sb, ...p })
  const inp = 'min-w-0 bg-transparent text-parch outline-none placeholder:text-dim focus:bg-night-3 rounded px-1 -mx-1'
  const row = (label: string, key: keyof StatBlock, ph = '') => (
    <label className="flex gap-2 text-[15px]">
      <span className="shrink-0 font-bold text-gold-2">{label}</span>
      <input value={sb[key] as string} placeholder={ph} onChange={e => set({ [key]: e.target.value } as Partial<StatBlock>)} className={`${inp} flex-1`} aria-label={label} />
    </label>
  )
  const block = (label: string, key: 'traits' | 'actions' | 'reactions', ph: string) => (
    <div>
      {label && <h4 className="display mb-1 border-b border-gold-deep/70 pb-0.5 text-[1.15rem] text-gold-2">{label}</h4>}
      <textarea value={sb[key]} placeholder={ph} rows={2} aria-label={label || 'Rasgos'}
        onChange={e => set({ [key]: e.target.value })}
        className={`autosize ${inp} w-full resize-none text-[15px] leading-relaxed`} />
    </div>
  )
  return (
    <section aria-label="Estadísticas" className="group/sb relative mb-8 rounded-lg border border-gold-deep/70 bg-night-2 p-1">
      <div className="space-y-3 rounded-md border border-bronze px-5 py-4">
        <button onClick={() => { if (confirm('¿Quitar el bloque de estadísticas?')) onRemove() }} aria-label="Quitar estadísticas"
          className="absolute right-3 top-3 rounded p-1 text-dim opacity-0 hover:text-blood group-hover/sb:opacity-100 focus-visible:opacity-100"><X size={15} /></button>
        <div>
          <h3 className="display text-[1.6rem] leading-tight text-gold">{name || 'Sin nombre'}</h3>
          <p className="flex flex-wrap gap-x-2 text-[15px] italic text-mute">
            <input aria-label="Tamaño" value={sb.size} onChange={e => set({ size: e.target.value })} className={`${inp} [field-sizing:content] min-w-[3ch]`} />
            <input aria-label="Tipo de criatura" value={sb.kind} onChange={e => set({ kind: e.target.value })} className={`${inp} [field-sizing:content] min-w-[3ch]`} />
            <input aria-label="Alineamiento" value={sb.alignment} onChange={e => set({ alignment: e.target.value })} className={`${inp} flex-1`} />
          </p>
        </div>
        <div className="gilt-rule" />
        <div className="space-y-0.5">
          {row('Clase de armadura', 'ac')}
          {row('Puntos de golpe', 'hp')}
          {row('Velocidad', 'speed')}
        </div>
        <div className="gilt-rule" />
        <div className="grid grid-cols-3 gap-y-2 text-center sm:grid-cols-6">
          {ABIL.map((a, i) => (
            <label key={a} className="block">
              <span className="block text-[13px] font-bold text-gold-2">{a}</span>
              <span className="flex items-baseline justify-center gap-1 tabular-nums">
                <input type="number" aria-label={a} value={sb.abilities[i]} min={1} max={30}
                  onChange={e => { const ab = [...sb.abilities] as StatBlock['abilities']; ab[i] = +e.target.value || 0; set({ abilities: ab }) }}
                  className={`${inp} w-[2.6rem] text-center text-[15px]`} />
                <span className="text-[14px] text-mute">({mod(sb.abilities[i])})</span>
              </span>
            </label>
          ))}
        </div>
        <div className="gilt-rule" />
        <div className="space-y-0.5">
          {row('Tiradas de salvación', 'saves', 'Des +4, Sab +2')}
          {row('Habilidades', 'skills', 'Sigilo +6, Percepción +4')}
          {row('Sentidos', 'senses')}
          {row('Idiomas', 'languages')}
          {row('Desafío', 'cr')}
        </div>
        <div className="gilt-rule" />
        {block('', 'traits', 'Rasgos. Uno por línea, p. ej.: Olfato agudo. Ventaja en Percepción basada en el olfato.')}
        {block('Acciones', 'actions', 'Mordisco. Ataque de arma cuerpo a cuerpo: +4 a impactar, alcance 1,5 m. Impacto: 6 (1d8 + 2) perforante.')}
        {block('Reacciones', 'reactions', 'Opcional')}
      </div>
    </section>
  )
}
