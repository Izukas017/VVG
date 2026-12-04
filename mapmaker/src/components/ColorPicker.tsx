import { useState } from 'react';
import { getPropFamily } from '../engine/props';
import { PropThumb } from './PropThumb';

const SWATCHES = [
  '#b0262a', '#e0661c', '#e0b020', '#3a9a3a', '#1fb0c8', '#2a50c0',
  '#7a36c0', '#e03a90', '#f2f2ee', '#8a8e94', '#5a3a22', '#1c1d22',
];

// Recolour control: free colour, quick swatches and a reset. The model keeps its light and shade.
export function ColorRow({
  label = 'Color',
  value,
  onChange,
}: {
  label?: string;
  value?: string;
  onChange: (color: string | undefined, commit: boolean) => void;
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
      <div className="control-row">
        <span>{label}</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <input
            type="color"
            value={value ?? '#ffffff'}
            onChange={(e) => onChange(e.target.value, false)}
            aria-label={label}
          />
          {value && (
            <button
              className="btn-secondary"
              style={{ padding: '2px 6px', fontSize: 10 }}
              onClick={() => onChange(undefined, true)}
            >
              Original
            </button>
          )}
        </div>
      </div>
      <div className="swatch-row">
        {SWATCHES.map((c) => (
          <button
            key={c}
            className={`color-swatch ${value === c ? 'active' : ''}`}
            style={{ background: c }}
            title={c}
            aria-label={`Color ${c}`}
            onClick={() => onChange(c, true)}
          />
        ))}
      </div>
    </div>
  );
}

// Other models of the same family (colours, wear, weather, finishes…), by category.
export function VariantPicker({ propId, onPick }: { propId: string; onPick: (id: string) => void }) {
  const groups = getPropFamily(propId);
  const current = groups.find((g) => g.items.some((p) => p.id === propId))?.id ?? 'base';
  const [tab, setTab] = useState<string | null>(null);
  const active = groups.find((g) => g.id === (tab ?? current)) ?? groups[0];
  const total = groups.reduce((n, g) => n + g.items.length, 0);
  if (!active || total < 2) return null;
  // Every name starts like the others ("Valla Larga de …"): show only what tells them apart.
  const split = active.items.map((p) => p.name.split(' '));
  let common = 0;
  while (split.every((w) => w.length > common + 1 && w[common] === split[0][common])) common++;
  while (common > 0 && ['de', 'del', 'con', 'en'].includes(split[0][common - 1].toLowerCase())) common--;
  const shortName = (name: string) => {
    if (active.items.length < 2 || common === 0) return name;
    const rest = name.split(' ').slice(common);
    if (['de', 'del', 'con', 'en'].includes(rest[0]?.toLowerCase())) rest.shift();
    const label = rest.join(' ');
    return label ? label.charAt(0).toUpperCase() + label.slice(1) : name;
  };
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div className="section-label" style={{ marginBottom: 0 }}>
        Variantes <span className="accordion-count">{total}</span>
      </div>
      <div className="chip-row">
        {groups.map((g) => (
          <button key={g.id} className={`chip ${g.id === active.id ? 'active' : ''}`} onClick={() => setTab(g.id)}>
            {g.label} · {g.items.length}
          </button>
        ))}
      </div>
      <div className="prop-grid variant-grid">
        {active.items.map((p) => (
          <button
            key={p.id}
            className={`prop-card ${p.id === propId ? 'active' : ''}`}
            title={p.name}
            onClick={() => onPick(p.id)}
          >
            <div className="prop-thumb">
              <PropThumb id={p.id} alt={p.name} />
            </div>
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', width: '100%', whiteSpace: 'nowrap' }}>
              {shortName(p.name)}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
