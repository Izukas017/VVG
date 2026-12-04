/** Tiradas con notación de dados: "2d6+3", "d20", "4d6kh3" (quedarse con los 3 más altos), "1d20+1d4-1". */
export interface Roll { expr: string; total: number; detail: string }

const rnd = (n: number) => 1 + Math.floor(Math.random() * n)

export function roll(expr: string): Roll | null {
  const clean = expr.toLowerCase().replace(/\s+/g, '')
  if (!clean || !/^[+-]?(\d*d\d+(k[hl]\d+)?|\d+)([+-](\d*d\d+(k[hl]\d+)?|\d+))*$/.test(clean)) return null
  let total = 0
  const parts: string[] = []
  for (const m of clean.matchAll(/([+-]?)(?:(\d*)d(\d+)(?:k([hl])(\d+))?|(\d+))/g)) {
    const sign = m[1] === '-' ? -1 : 1
    if (m[6]) { total += sign * +m[6]; parts.push(`${sign < 0 ? '−' : parts.length ? '+' : ''}${m[6]}`); continue }
    const count = Math.min(+(m[2] || 1), 100), sides = +m[3]
    if (sides < 2 || sides > 1000) return null
    const dice = Array.from({ length: count }, () => rnd(sides))
    let kept = dice
    if (m[4]) {
      const k = Math.min(+m[5], count)
      kept = [...dice].sort((a, b) => m[4] === 'h' ? b - a : a - b).slice(0, k)
    }
    const sum = kept.reduce((a, b) => a + b, 0)
    total += sign * sum
    parts.push(`${sign < 0 ? '−' : parts.length ? '+' : ''}[${dice.join(', ')}]${m[4] ? `→${sum}` : ''}`)
  }
  return { expr, total, detail: parts.join(' ') }
}

/** Primer número de un texto, p. ej. "22 (4d8 + 4)" → 22. */
export const firstNumber = (s: string) => { const m = s.match(/-?\d+/); return m ? +m[0] : 0 }
export const abilityMod = (n: number) => Math.floor((n - 10) / 2)
