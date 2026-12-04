import { Link } from 'react-router-dom'
import { TYPE_META } from '../db'
import type { Entry } from '../types'
import { TypeIcon } from './TypeIcon'

export function EntryCard({ e }: { e: Entry }) {
  return (
    <Link to={`/w/${e.worldId}/e/${e.id}`}
      className="group overflow-hidden rounded-xl border border-ink-800 bg-ink-900 transition hover:-translate-y-0.5 hover:border-ink-700">
      <div className="flex aspect-[4/3] items-center justify-center bg-ink-850">
        {e.image
          ? <img src={e.image} alt="" className="h-full w-full object-cover" />
          : <TypeIcon type={e.type} size={32} className="opacity-40" />}
      </div>
      <div className="p-3">
        <div className="mb-0.5 text-[11px] font-medium uppercase tracking-wide" style={{ color: TYPE_META[e.type].color }}>{TYPE_META[e.type].label}</div>
        <div className="truncate font-medium">{e.title}</div>
        {e.summary && <div className="line-clamp-2 text-xs text-ink-500">{e.summary}</div>}
      </div>
    </Link>
  )
}
