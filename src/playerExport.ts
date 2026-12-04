import { generateHTML } from '@tiptap/core'
import Mention from '@tiptap/extension-mention'
import type { JSONContent } from '@tiptap/react'
import { db, TYPE_META } from './db'
import { baseExtensions } from './components/extensions'
import { calendarOf, compareDates, formatRange } from './calendar'
import { relationsOf } from './relations'
import type { Entry } from './types'

const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))

/** Quita bloques secretos y convierte en texto las menciones a entradas ocultas. */
function strip(node: JSONContent, visible: Set<string>): JSONContent | null {
  if (node.type === 'secret') return null
  if (node.type === 'mention' && !visible.has(node.attrs?.id)) return { type: 'text', text: node.attrs?.label || '…' }
  if (!node.content) return node
  return { ...node, content: node.content.map(n => strip(n, visible)).filter((n): n is JSONContent => !!n) }
}

const extensions = [
  ...baseExtensions,
  Mention.configure({
    renderHTML: ({ node }) => ['a', { href: `#e-${node.attrs.id}`, class: 'mention' }, `${node.attrs.label ?? ''}`],
  }),
]

/**
 * Genera un único archivo HTML de solo lectura para los jugadores:
 * sin entradas secretas, sin bloques «Solo para el máster» y sin enlaces a lo oculto.
 */
export async function buildPlayerHTML(worldId: string) {
  const world = (await db.worlds.get(worldId))!
  const all = await db.entries.where('worldId').equals(worldId).toArray()
  const entries = all.filter(e => !e.secret).sort((a, b) => a.title.localeCompare(b.title))
  const visible = new Set(entries.map(e => e.id))
  const cal = calendarOf(world)

  const body = (e: Entry) => {
    if (!e.content) return ''
    const c = strip(e.content, visible)
    try { return c ? generateHTML(c, extensions) : '' } catch { return '' }
  }
  const card = (e: Entry) => {
    const rels = relationsOf(e, entries)
    const fields = e.infobox.filter(f => f.key && f.value)
    const when = formatRange(e.date, e.endDate, cal)
    return `<article id="e-${e.id}" class="entry" data-title="${esc(e.title.toLowerCase())}" data-type="${e.type}">
  <p class="kind">${esc(TYPE_META[e.type].label)}${when ? ` · ${esc(when)}` : ''}</p>
  <h2>${esc(e.title || 'Sin título')}</h2>
  ${e.summary ? `<p class="summary">${esc(e.summary)}</p>` : ''}
  <div class="cols"><div class="text">${body(e)}</div>
  ${e.image || fields.length || rels.length ? `<aside>
    ${e.image ? `<img src="${e.image}" alt="">` : ''}
    ${fields.length ? `<dl>${fields.map(f => `<dt>${esc(f.key)}</dt><dd>${esc(f.value)}</dd>`).join('')}</dl>` : ''}
    ${rels.length ? `<ul class="rels">${rels.map(r => `<li>${esc(r.label)} <a href="#e-${r.other.id}">${esc(r.other.title)}</a></li>`).join('')}</ul>` : ''}
  </aside>` : ''}</div>
</article>`
  }
  const timeline = entries.filter(e => e.date).sort((a, b) => compareDates(a.date!, b.date!))

  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(world.name)}</title>
<style>
:root{color-scheme:dark;--bg:#0f0d0b;--panel:#18150f;--line:#2f2920;--text:#ece4d4;--text2:#c9bea9;--dim:#8c8170;--gold:#d6b16a;--gold2:#e8c987}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text2);font:17px/1.65 "Alegreya Sans",system-ui,sans-serif}
h1,h2,h3{font-family:Alegreya,Georgia,serif;font-weight:600;color:var(--text);letter-spacing:-.01em;line-height:1.1}
a{color:var(--gold2)}header{padding:48px 24px 24px;border-bottom:1px solid var(--line);background:radial-gradient(90% 120% at 80% -10%,#3a2c18,#1a150f 45%,#0f0d0b)}
header h1{font-size:clamp(2.4rem,6vw,4rem);margin:0}header p{max-width:60ch;margin:.4em 0 0}
.wrap{max-width:1100px;margin:0 auto;padding:0 24px}
nav{position:sticky;top:0;z-index:2;background:rgb(15 13 11/.95);border-bottom:1px solid var(--line);padding:10px 0}
nav input{width:100%;background:var(--panel);border:1px solid #4a4033;border-radius:6px;color:var(--text);padding:8px 12px;font:inherit}
.index{columns:3 200px;padding:20px 0;margin:0;list-style:none}.index li{break-inside:avoid;padding:2px 0}
.index small{color:var(--dim)}
.entry{border-top:1px solid var(--line);padding:32px 0;scroll-margin-top:64px}.entry h2{font-size:2rem;margin:.1em 0}
.kind{color:var(--gold);font-size:14px;margin:0}.summary{font-family:Alegreya,Georgia,serif;font-style:italic;font-size:1.2rem;margin:.2em 0 1em}
.cols{display:flex;gap:32px;flex-wrap:wrap}.text{flex:1 1 420px;max-width:68ch}.text h1,.text h2{color:var(--gold2);font-size:1.4rem}
aside{flex:0 0 280px;border:1px solid #8a6d35;border-radius:8px;padding:12px;background:var(--panel);align-self:flex-start}
aside img{width:100%;border-radius:4px;display:block;margin-bottom:8px}
dl{display:grid;grid-template-columns:auto 1fr;gap:4px 12px;margin:0}dt{color:var(--dim);font-size:14px}dd{margin:0;color:var(--text)}
.rels{list-style:none;padding:8px 0 0;margin:8px 0 0;border-top:1px solid var(--line);font-size:15px}
.mention{text-decoration-color:rgb(214 177 106/.45);text-underline-offset:4px}
blockquote{border:1px solid var(--line);background:var(--panel);margin:0 0 1em;padding:12px 20px;border-radius:6px;font-style:italic}
.tl{list-style:none;padding:0 0 0 20px;border-left:1px solid #8a6d35}.tl li{padding:4px 0}.tl small{color:var(--gold)}
img{max-width:100%;border-radius:6px}mark{background:rgb(214 177 106/.3);color:inherit}
table{border-collapse:collapse;margin:0 0 1em;width:100%}td,th{border:1px solid var(--line);padding:6px 10px;text-align:left;vertical-align:top}th{background:var(--panel);color:var(--text)}
section>h2{font-size:1.6rem;margin:32px 0 8px}footer{color:var(--dim);font-size:13px;padding:32px 0}
</style></head><body>
<header><div class="wrap"><h1>${esc(world.name)}</h1>${world.description ? `<p>${esc(world.description)}</p>` : ''}</div></header>
<nav><div class="wrap"><input type="search" placeholder="Buscar en ${entries.length} entradas" aria-label="Buscar" oninput="f(this.value)"></div></nav>
<main class="wrap">
<ul class="index">${entries.map(e => `<li data-title="${esc(e.title.toLowerCase())}"><a href="#e-${e.id}">${esc(e.title || 'Sin título')}</a> <small>${esc(TYPE_META[e.type].label)}</small></li>`).join('')}</ul>
${timeline.length ? `<section><h2>Línea temporal</h2><ol class="tl">${timeline.map(e => `<li><small>${esc(formatRange(e.date, e.endDate, cal))}</small> · <a href="#e-${e.id}">${esc(e.title)}</a></li>`).join('')}</ol></section>` : ''}
${entries.map(card).join('\n')}
<footer>Versión para jugadores exportada con VVG el ${new Date().toLocaleDateString('es-ES')}.</footer>
</main>
<script>function f(q){q=q.toLowerCase();document.querySelectorAll('[data-title]').forEach(function(n){n.style.display=n.dataset.title.indexOf(q)<0?'none':''})}</script>
</body></html>`
}
