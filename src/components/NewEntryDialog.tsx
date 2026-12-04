import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FileText, Trash2, X } from 'lucide-react'
import { createEntry, db, TYPE_META, TYPES } from '../db'
import { BUILTIN_TEMPLATES, EMPTY_STATBLOCK } from '../templates'
import type { EntryType, Template, World } from '../types'
import { TypeIcon } from './TypeIcon'

export async function createFromTemplate(worldId: string, t: Template | null, type: EntryType, folderId: string | null) {
  const label = TYPE_META[type].label.toLowerCase()
  return createEntry(worldId, {
    type, folderId,
    title: t ? '' : `Nuevo ${label}`, // con plantilla se deja vacío: el marcador invita a escribir el nombre
    infobox: t?.fields.map(key => ({ key, value: '' })),
    content: t?.content ? structuredClone(t.content) : null,
    statblock: t?.statblock ? { ...EMPTY_STATBLOCK } : null,
  })
}

/** Elegir tipo y plantilla al crear una entrada. */
export function NewEntryDialog({ world, folderId, open, onClose }: {
  world: World; folderId: string | null; open: boolean; onClose: () => void
}) {
  const navigate = useNavigate()
  const [type, setType] = useState<EntryType>('character')
  useEffect(() => {
    if (!open) return
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [open, onClose])
  if (!open) return null
  const mine = (world.templates ?? []).filter(t => t.type === type)
  const builtin = BUILTIN_TEMPLATES.filter(t => t.type === type)
  const go = async (t: Template | null) => {
    const id = await createFromTemplate(world.id, t, type, folderId)
    onClose()
    navigate(`/w/${world.id}/e/${id}`)
  }
  const card = (t: Template | null, own = false) => (
    <li key={t?.id ?? 'blank'} className="group relative">
      <button onClick={() => go(t)} className="flex h-full w-full flex-col items-start gap-1 rounded-lg border border-bronze bg-night-3/40 p-3 text-left transition-colors hover:border-gold-deep hover:bg-night-3">
        <span className="flex items-center gap-2 text-[16px] text-parch group-hover:text-gold-2">
          {t ? <TypeIcon type={t.type} size={15} className="text-gold/80" /> : <FileText size={15} className="text-gold/80" aria-hidden />}
          {t ? t.name : 'En blanco'}
        </span>
        <span className="line-clamp-2 text-[13px] text-dim">
          {t ? [t.statblock && 'Estadísticas 5e', t.fields.join(', ')].filter(Boolean).join(' · ') || 'Sin campos' : 'Empieza desde cero'}
        </span>
      </button>
      {own && (
        <button aria-label={`Borrar plantilla ${t!.name}`} title="Borrar plantilla"
          onClick={() => { if (confirm(`¿Borrar la plantilla "${t!.name}"?`)) db.worlds.update(world.id, { templates: (world.templates ?? []).filter(x => x.id !== t!.id) }) }}
          className="absolute right-2 top-2 rounded p-1 text-dim opacity-0 hover:text-blood group-hover:opacity-100 focus-visible:opacity-100"><Trash2 size={13} /></button>
      )}
    </li>
  )
  return (
    <div className="fixed inset-0 z-40 flex items-start justify-center overflow-y-auto bg-black/65 px-3 py-[8vh] backdrop-blur-[2px]" onMouseDown={onClose}>
      <div role="dialog" aria-modal aria-labelledby="ne-title" className="panel w-full max-w-2xl rounded-xl border-bronze-2 p-5" onMouseDown={e => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h2 id="ne-title" className="display text-[1.6rem] text-parch">Nueva entrada</h2>
          <button aria-label="Cerrar" onClick={onClose} className="rounded p-1 text-dim hover:text-parch"><X size={18} /></button>
        </div>
        <div role="group" aria-label="Tipo" className="mt-3 flex flex-wrap gap-1.5">
          {TYPES.map(t => (
            <button key={t} className="btn py-1" aria-pressed={type === t} onClick={() => setType(t)}>
              <TypeIcon type={t} size={15} />{TYPE_META[t].label}
            </button>
          ))}
        </div>
        <div className="mt-4 gilt-rule opacity-60" />
        <ul className="mt-4 grid gap-2 sm:grid-cols-2">
          {card(null)}
          {builtin.map(t => card(t))}
          {mine.map(t => card(t, true))}
        </ul>
        {mine.length === 0 && <p className="mt-3 text-[13px] text-dim">Puedes guardar cualquier entrada como plantilla con el botón «Plantilla» de su cabecera.</p>}
      </div>
    </div>
  )
}
