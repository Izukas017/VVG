import { strToU8, zipSync } from 'fflate'
import type { JSONContent } from '@tiptap/react'
import { db, TYPE_META } from './db'
import { calendarOf, formatRange } from './calendar'
import { relationsOf } from './relations'
import type { Entry } from './types'

const safe = (s: string) => (s || 'Sin título').replace(/[\\/:*?"<>|#^[\]]/g, '').trim().slice(0, 100) || 'Sin título'

/** Convierte el documento del editor a Markdown. Las menciones salen como [[enlaces]] (estilo Obsidian). */
function toMd(doc: JSONContent | null, names: Map<string, string>, images: Map<string, Uint8Array>): string {
  if (!doc) return ''
  const inline = (nodes: JSONContent[] = []): string => nodes.map(n => {
    if (n.type === 'hardBreak') return '  \n'
    if (n.type === 'mention') return `[[${names.get(n.attrs?.id) ?? n.attrs?.label ?? ''}]]`
    if (n.type === 'image') return img(n)
    const raw = n.text ?? ''
    // Los espacios de los bordes van fuera de las marcas (**hola** y no **hola **)
    const lead = raw.match(/^\s*/)![0], trail = raw.slice(lead.length).match(/\s*$/)![0]
    let t = raw.trim()
    if (!t) return raw
    for (const m of n.marks ?? []) {
      if (m.type === 'bold') t = `**${t}**`
      else if (m.type === 'italic') t = `*${t}*`
      else if (m.type === 'strike') t = `~~${t}~~`
      else if (m.type === 'code') t = `\`${t}\``
      else if (m.type === 'highlight') t = `==${t}==`
      else if (m.type === 'link') t = `[${t}](${m.attrs?.href})`
    }
    return lead + t + trail
  }).join('')
  const img = (n: JSONContent) => {
    const src: string = n.attrs?.src ?? ''
    const m = src.match(/^data:image\/(\w+);base64,(.*)$/)
    if (!m) return `![${n.attrs?.alt ?? ''}](${src})`
    const name = `imagenes/img-${images.size + 1}.${m[1] === 'jpeg' ? 'jpg' : m[1]}`
    images.set(name, Uint8Array.from(atob(m[2]), c => c.charCodeAt(0)))
    return `![${n.attrs?.alt ?? ''}](../${name})`
  }
  const block = (n: JSONContent, prefix = ''): string => {
    const kids = n.content ?? []
    switch (n.type) {
      case 'doc': return kids.map(k => block(k)).filter(Boolean).join('\n\n')
      case 'paragraph': return prefix + inline(kids)
      case 'heading': return `${'#'.repeat(Math.min((n.attrs?.level ?? 1) + 1, 6))} ${inline(kids)}`
      case 'blockquote': return kids.map(k => block(k)).join('\n\n').split('\n').map(l => `> ${l}`).join('\n')
      case 'secret': return '> [!secret] Solo para el máster\n' + kids.map(k => block(k)).join('\n\n').split('\n').map(l => `> ${l}`).join('\n')
      case 'horizontalRule': return '---'
      case 'image': return img(n)
      case 'bulletList': case 'orderedList':
        return kids.map((li, i) => {
          const mark = n.type === 'bulletList' ? '- ' : `${i + 1}. `
          return (li.content ?? []).map((c, j) => (j === 0 ? mark : '   ') + block(c).split('\n').join('\n   ')).join('\n')
        }).join('\n')
      case 'table': {
        const rows = kids.map(r => (r.content ?? []).map(c => (c.content ?? []).map(p => inline(p.content)).join(' ').replace(/\|/g, '\\|')))
        if (!rows.length) return ''
        const w = Math.max(...rows.map(r => r.length))
        const line = (r: string[]) => `| ${Array.from({ length: w }, (_, i) => r[i] ?? '').join(' | ')} |`
        return [line(rows[0]), `|${' --- |'.repeat(w)}`, ...rows.slice(1).map(line)].join('\n')
      }
      default: return inline(kids)
    }
  }
  return block(doc)
}

/** Exporta el mundo como .zip de archivos Markdown: una carpeta por tipo, listo para abrir en Obsidian. */
export async function buildMarkdownZip(worldId: string) {
  const world = (await db.worlds.get(worldId))!
  const entries = await db.entries.where('worldId').equals(worldId).toArray()
  const cal = calendarOf(world)
  // Nombres únicos por si dos entradas se llaman igual
  const names = new Map<string, string>(), used = new Set<string>()
  for (const e of entries) {
    let n = safe(e.title), i = 2
    while (used.has(n.toLowerCase())) n = `${safe(e.title)} ${i++}`
    used.add(n.toLowerCase()); names.set(e.id, n)
  }
  const images = new Map<string, Uint8Array>()
  const files: Record<string, Uint8Array> = {}
  const yaml = (s: string) => JSON.stringify(s)
  for (const e of entries) {
    const fm = [`tipo: ${yaml(TYPE_META[e.type].label)}`]
    if (e.tags.length) fm.push(`tags: [${e.tags.map(yaml).join(', ')}]`)
    if (e.date) fm.push(`fecha: ${yaml(formatRange(e.date, e.endDate, cal))}`)
    if (e.secret) fm.push('secreta: true')
    for (const f of e.infobox) if (f.key && f.value) fm.push(`${yaml(f.key)}: ${yaml(f.value)}`)
    const rels = relationsOf(e, entries).map(r => `- ${r.label} [[${names.get(r.other.id)}]]`)
    const parts = [`---\n${fm.join('\n')}\n---`, `# ${e.title || 'Sin título'}`]
    if (e.summary) parts.push(`*${e.summary}*`)
    if (e.image) parts.push(toMd({ type: 'doc', content: [{ type: 'image', attrs: { src: e.image, alt: e.title } }] }, names, images))
    const body = toMd(e.content, names, images)
    if (body) parts.push(body)
    if (e.statblock) {
      const sb = e.statblock, ab = ['FUE', 'DES', 'CON', 'INT', 'SAB', 'CAR']
      const mod = (n: number) => { const m = Math.floor((n - 10) / 2); return m >= 0 ? `+${m}` : `${m}` }
      const lines = [`## Estadísticas`, `*${[sb.size, sb.kind].filter(Boolean).join(' ')}${sb.alignment ? `, ${sb.alignment}` : ''}*`, '',
        `**Clase de armadura** ${sb.ac}  `, `**Puntos de golpe** ${sb.hp}  `, `**Velocidad** ${sb.speed}`, '',
        `| ${ab.join(' | ')} |`, `|${' --- |'.repeat(6)}`, `| ${sb.abilities.map(n => `${n} (${mod(n)})`).join(' | ')} |`, '']
      for (const [k, v] of [['Tiradas de salvación', sb.saves], ['Habilidades', sb.skills], ['Sentidos', sb.senses], ['Idiomas', sb.languages], ['Desafío', sb.cr]])
        if (v) lines.push(`**${k}** ${v}  `)
      if (sb.traits) lines.push('', sb.traits)
      if (sb.actions) lines.push('', '### Acciones', sb.actions)
      if (sb.reactions) lines.push('', '### Reacciones', sb.reactions)
      parts.push(lines.join('\n'))
    }
    if (rels.length) parts.push('## Relaciones\n' + rels.join('\n'))
    files[`${TYPE_META[e.type].plural}/${names.get(e.id)}.md`] = strToU8(parts.join('\n\n') + '\n')
  }
  for (const [k, v] of images) files[k] = v
  files['LEEME.md'] = strToU8(`# ${world.name}\n\n${world.description}\n\nExportado desde VVG el ${new Date().toLocaleDateString('es-ES')}. ${entries.length} entradas.\n`)
  return new Blob([zipSync(files, { level: 6 }) as Uint8Array<ArrayBuffer>], { type: 'application/zip' })
}
