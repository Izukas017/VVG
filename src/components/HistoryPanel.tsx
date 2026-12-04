import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { History, X } from 'lucide-react'
import { generateText } from '@tiptap/core'
import Mention from '@tiptap/extension-mention'
import { db, type EntryVersion } from '../db'
import { baseExtensions } from './extensions'

const ext = [...baseExtensions, Mention]
const text = (v: EntryVersion) => { try { return v.content ? generateText(v.content, ext) : '' } catch { return '' } }

/** Lista de versiones anteriores de una entrada, con vista previa y restaurar. */
export function HistoryPanel({ entryId, onRestore, onClose }: { entryId: string; onRestore: (v: EntryVersion) => void; onClose: () => void }) {
  const versions = useLiveQuery(() => db.versions.where('entryId').equals(entryId).reverse().toArray(), [entryId]) ?? []
  const [sel, setSel] = useState<EntryVersion | null>(null)
  const shown = sel ?? versions[0]
  return (
    <div className="fixed inset-0 z-40 flex items-start justify-center overflow-y-auto bg-black/65 px-3 py-[6vh] backdrop-blur-[2px]" onMouseDown={onClose}>
      <div role="dialog" aria-modal aria-labelledby="hist" className="panel flex w-full max-w-4xl flex-col rounded-xl border-bronze-2 p-5 md:flex-row md:gap-5" onMouseDown={e => e.stopPropagation()}>
        <div className="md:w-64 md:shrink-0">
          <div className="flex items-center justify-between">
            <h2 id="hist" className="display flex items-center gap-2 text-[1.5rem] text-parch"><History size={18} className="text-gold" aria-hidden /> Historial</h2>
            <button aria-label="Cerrar" onClick={onClose} className="rounded p-1 text-dim hover:text-parch md:hidden"><X size={18} /></button>
          </div>
          <p className="mt-1 text-[13px] text-dim">Se guarda una versión cada 10 minutos de edición.</p>
          {versions.length === 0
            ? <p className="mt-4 text-[15px] italic text-dim">Aún no hay versiones anteriores.</p>
            : <ul className="mt-3 max-h-[50vh] space-y-0.5 overflow-y-auto">
                {versions.map(v => (
                  <li key={v.id}>
                    <button onClick={() => setSel(v)} aria-pressed={shown?.id === v.id}
                      className={`w-full rounded-md px-3 py-1.5 text-left text-[15px] ${shown?.id === v.id ? 'bg-night-3 text-gold-2' : 'text-parch-2 hover:bg-night-3'}`}>
                      {new Date(v.at).toLocaleString('es-ES', { dateStyle: 'medium', timeStyle: 'short' })}
                    </button>
                  </li>
                ))}
              </ul>}
        </div>
        <div className="mt-4 min-w-0 flex-1 md:mt-0">
          <div className="flex justify-end"><button aria-label="Cerrar" onClick={onClose} className="hidden rounded p-1 text-dim hover:text-parch md:block"><X size={18} /></button></div>
          {shown && (
            <>
              <h3 className="display text-[1.6rem] text-parch">{shown.title || 'Sin título'}</h3>
              {shown.summary && <p className="font-display italic text-parch-2">{shown.summary}</p>}
              <div className="mt-3 max-h-[50vh] overflow-y-auto whitespace-pre-wrap rounded-lg border border-bronze bg-night-2 p-4 text-[15px] text-parch-2">{text(shown) || 'Sin texto.'}</div>
              <button className="btn btn-gold mt-4" onClick={() => { if (confirm('¿Restaurar esta versión? La actual se guarda también en el historial.')) onRestore(shown) }}>Restaurar esta versión</button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
