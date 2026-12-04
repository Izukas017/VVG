/**
 * Pellizco con dos dedos. Lleva la cuenta de los punteros activos y, cuando hay dos,
 * llama a onZoom con el factor de cambio de distancia entre ellos.
 */
export function createPinch(onZoom: (factor: number) => void) {
  const pts = new Map<number, { x: number; y: number }>()
  let last = 0
  const dist = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y) }
  return {
    down(e: React.PointerEvent) { pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size === 2) last = dist() },
    /** Devuelve true si el gesto es un pellizco (y el arrastre normal debe ignorarse). */
    move(e: React.PointerEvent) {
      if (!pts.has(e.pointerId)) return false
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (pts.size < 2) return false
      const d = dist()
      if (last > 0 && d > 0) onZoom(d / last)
      last = d
      return true
    },
    up(e: React.PointerEvent) { pts.delete(e.pointerId); last = 0 },
    get active() { return pts.size >= 2 },
  }
}
