/** Generador de nombres por sílabas. Original: no usa listas de ningún juego ni libro. */
type Style = { label: string; start: string[]; mid: string[]; end: string[]; parts?: [number, number] }

export const NAME_STYLES: Record<string, Style> = {
  human: { label: 'Humano', start: ['Al', 'Ber', 'Cal', 'Dar', 'El', 'Gar', 'Hal', 'Is', 'Jo', 'Mar', 'Ro', 'Se', 'Tor', 'Wil', 'Ed', 'Lu', 'Ma', 'Ri'],
    mid: ['a', 'e', 'o', 'an', 'el', 'ri', 'mo', 'de', 'na'], end: ['ric', 'win', 'da', 'na', 'mund', 'ton', 'bert', 'ra', 'lia', 'mon', 'ces', 'do'] },
  elf: { label: 'Élfico', start: ['Ae', 'Ca', 'El', 'Fae', 'Ith', 'Lae', 'Mi', 'Nae', 'Syl', 'Thal', 'Va', 'Ys', 'Ara', 'Lu'],
    mid: ['la', 'ri', 'the', 'va', 'ne', 'li', 'sae', 'mi', 'ren'], end: ['ndil', 'wen', 'rion', 'thas', 'riel', 'lith', 'nor', 'ssa', 'vyr', 'iel', 'aen'], parts: [1, 2] },
  dwarf: { label: 'Enano', start: ['Bal', 'Bor', 'Dur', 'Gim', 'Grom', 'Hel', 'Kaz', 'Mor', 'Rur', 'Thor', 'Brun', 'Dag', 'Har'],
    mid: ['a', 'i', 'u', 'o'], end: ['din', 'grim', 'rak', 'dek', 'gar', 'li', 'mund', 'dra', 'nar', 'drik', 'hild'], parts: [0, 1] },
  orc: { label: 'Orco', start: ['Gr', 'Kr', 'Ur', 'Mog', 'Zug', 'Thr', 'Gor', 'Rag', 'Shu', 'Az', 'Brak'],
    mid: ['a', 'o', 'u', 'ag', 'ok'], end: ['ash', 'gul', 'nak', 'thak', 'rog', 'zug', 'mak', 'grim', 'uk', 'goth'], parts: [0, 1] },
  place: { label: 'Lugar', start: ['Alta', 'Bruma', 'Ceniza', 'Cuervo', 'Fría', 'Hondo', 'Lobo', 'Piedra', 'Roble', 'Sal', 'Sombra', 'Vado', 'Torre', 'Pino'],
    mid: [''], end: ['mar', 'valle', 'puerto', 'fuente', 'monte', 'rrota', 'hoya', 'castro', 'llano', 'vega', 'cruz'], parts: [0, 0] },
  tavern: { label: 'Taberna', start: [], mid: [], end: [] },
}

const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)]
const ADJ = ['Borracho', 'Dorado', 'Tuerto', 'Risueño', 'Oxidado', 'Errante', 'Dormido', 'Último', 'Cojo', 'Plateado', 'Hambriento']
const NOUN = ['Grifo', 'Jabalí', 'Dragón', 'Caldero', 'Cuervo', 'Barril', 'Yelmo', 'Ganso', 'Trasgo', 'Farol', 'Unicornio']

export function makeName(style: string) {
  if (style === 'tavern') return `El ${pick(NOUN)} ${pick(ADJ)}`
  const s = NAME_STYLES[style] ?? NAME_STYLES.human
  const [lo, hi] = s.parts ?? [0, 1]
  const n = lo + Math.floor(Math.random() * (hi - lo + 1))
  let name = pick(s.start)
  for (let i = 0; i < n; i++) name += pick(s.mid)
  name += pick(s.end)
  return name.charAt(0).toUpperCase() + name.slice(1)
}
