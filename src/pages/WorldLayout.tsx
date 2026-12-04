import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useNavigate, useParams } from 'react-router-dom'
import {
  ChevronDown, ChevronRight, Compass, Folder as FolderIcon, FolderPlus, Home, MoreHorizontal, Plus, Search, Pencil, Trash2, ArrowLeft,
} from 'lucide-react'
import { createEntry, createFolder, db, deleteFolder } from '../db'
import type { Entry, Folder } from '../types'
import { TypeIcon } from '../components/TypeIcon'
import { SearchPalette } from '../components/SearchPalette'

export function WorldLayout() {
  const { worldId = '' } = useParams()
  const world = useLiveQuery(() => db.worlds.get(worldId), [worldId])
  const folders = useLiveQuery(() => db.folders.where('worldId').equals(worldId).sortBy('order'), [worldId]) ?? []
  const entries = useLiveQuery(() => db.entries.where('worldId').equals(worldId).toArray(), [worldId]) ?? []
  const [search, setSearch] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearch(s => !s) }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])

  if (world === undefined) return null
  if (world === null) return <div className="p-10">Este mundo no existe. <Link to="/" className="text-accent-soft">Volver</Link></div>

  const newEntry = async (folderId: string | null = null) => navigate(`/w/${worldId}/e/${await createEntry(worldId, { folderId })}`)
  const newFolder = async (parentId: string | null = null) => {
    const n = prompt('Nombre de la carpeta')
    if (n?.trim()) await createFolder(worldId, n.trim(), parentId)
  }
  const move = (id: string, kind: 'entry' | 'folder', target: string | null) => {
    if (kind === 'entry') db.entries.update(id, { folderId: target })
    else if (id !== target && !isDescendant(folders, target, id)) db.folders.update(id, { parentId: target })
  }

  const nav = 'flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-ink-300 hover:bg-ink-850'
  return (
    <div className="flex h-full">
      <aside className="flex w-64 shrink-0 flex-col border-r border-ink-800 bg-ink-900">
        <div className="border-b border-ink-800 p-3">
          <Link to="/" className="mb-2 flex items-center gap-1 text-xs text-ink-500 hover:text-ink-300"><ArrowLeft size={12} /> Mundos</Link>
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full" style={{ background: world.color }} />
            <h1 className="truncate font-serif text-lg font-semibold">{world.name}</h1>
          </div>
        </div>
        <div className="space-y-0.5 p-2">
          <button onClick={() => setSearch(true)} className={`${nav} w-full`}>
            <Search size={16} /> Buscar <kbd className="ml-auto rounded bg-ink-800 px-1.5 text-[10px] text-ink-500">Ctrl K</kbd>
          </button>
          <NavLink end to={`/w/${worldId}`} className={({ isActive }) => `${nav} ${isActive ? 'bg-ink-850 text-ink-100' : ''}`}><Home size={16} /> Inicio</NavLink>
          <NavLink to={`/w/${worldId}/explore`} className={({ isActive }) => `${nav} ${isActive ? 'bg-ink-850 text-ink-100' : ''}`}><Compass size={16} /> Explorar</NavLink>
        </div>
        <div className="flex items-center justify-between px-4 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wider text-ink-500">
          Documentos
          <div className="flex gap-1">
            <button title="Nueva carpeta" onClick={() => newFolder()} className="rounded p-0.5 hover:bg-ink-800 hover:text-ink-100"><FolderPlus size={14} /></button>
            <button title="Nueva entrada" onClick={() => newEntry()} className="rounded p-0.5 hover:bg-ink-800 hover:text-ink-100"><Plus size={14} /></button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-2 pb-4"
          onDragOver={e => e.preventDefault()}
          onDrop={e => { const d = readDrag(e); if (d) move(d.id, d.kind, null) }}>
          <Tree worldId={worldId} parentId={null} folders={folders} entries={entries} depth={0}
            onNewEntry={newEntry} onNewFolder={newFolder} onMove={move} />
          {entries.length === 0 && folders.length === 0 && (
            <button onClick={() => newEntry()} className="mt-2 w-full rounded-lg border border-dashed border-ink-700 py-6 text-sm text-ink-500 hover:text-ink-300">
              + Crea tu primera entrada
            </button>
          )}
        </div>
      </aside>
      <main className="min-w-0 flex-1 overflow-y-auto">
        <Outlet />
      </main>
      <SearchPalette worldId={worldId} open={search} onClose={() => setSearch(false)} />
    </div>
  )
}

function isDescendant(folders: Folder[], node: string | null, ancestor: string): boolean {
  while (node) {
    if (node === ancestor) return true
    node = folders.find(f => f.id === node)?.parentId ?? null
  }
  return false
}

function readDrag(e: React.DragEvent): { id: string; kind: 'entry' | 'folder' } | null {
  e.preventDefault(); e.stopPropagation()
  try { return JSON.parse(e.dataTransfer.getData('application/x-vvg')) } catch { return null }
}

function Tree({ worldId, parentId, folders, entries, depth, onNewEntry, onNewFolder, onMove }: {
  worldId: string; parentId: string | null; folders: Folder[]; entries: Entry[]; depth: number
  onNewEntry: (f: string | null) => void; onNewFolder: (p: string | null) => void
  onMove: (id: string, kind: 'entry' | 'folder', target: string | null) => void
}) {
  const subs = folders.filter(f => f.parentId === parentId)
  const items = entries.filter(e => e.folderId === parentId).sort((a, b) => a.title.localeCompare(b.title))
  return (
    <>
      {subs.map(f => <FolderNode key={f.id} {...{ worldId, folders, entries, depth, onNewEntry, onNewFolder, onMove }} folder={f} />)}
      {items.map(e => (
        <NavLink key={e.id} to={`/w/${worldId}/e/${e.id}`} draggable
          onDragStart={ev => ev.dataTransfer.setData('application/x-vvg', JSON.stringify({ id: e.id, kind: 'entry' }))}
          style={{ paddingLeft: 8 + depth * 14 }}
          className={({ isActive }) => `flex items-center gap-2 rounded-lg py-1 pr-2 text-sm ${isActive ? 'bg-accent/20 text-ink-100' : 'text-ink-300 hover:bg-ink-850'}`}>
          <TypeIcon type={e.type} size={14} /> <span className="truncate">{e.title || 'Sin título'}</span>
        </NavLink>
      ))}
    </>
  )
}

function FolderNode({ folder, depth, ...rest }: {
  folder: Folder; worldId: string; folders: Folder[]; entries: Entry[]; depth: number
  onNewEntry: (f: string | null) => void; onNewFolder: (p: string | null) => void
  onMove: (id: string, kind: 'entry' | 'folder', target: string | null) => void
}) {
  const [open, setOpen] = useState(true)
  const [menu, setMenu] = useState(false)
  const [over, setOver] = useState(false)
  return (
    <div>
      <div draggable
        onDragStart={ev => { ev.stopPropagation(); ev.dataTransfer.setData('application/x-vvg', JSON.stringify({ id: folder.id, kind: 'folder' })) }}
        onDragOver={e => { e.preventDefault(); e.stopPropagation(); setOver(true) }}
        onDragLeave={() => setOver(false)}
        onDrop={e => { setOver(false); const d = readDrag(e); if (d) { rest.onMove(d.id, d.kind, folder.id); setOpen(true) } }}
        style={{ paddingLeft: 4 + depth * 14 }}
        className={`group relative flex items-center gap-1 rounded-lg py-1 pr-1 text-sm text-ink-300 hover:bg-ink-850 ${over ? 'ring-1 ring-accent' : ''}`}>
        <button onClick={() => setOpen(!open)} className="flex min-w-0 flex-1 items-center gap-1">
          {open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          <FolderIcon size={14} className="text-ink-500" />
          <span className="truncate">{folder.name}</span>
        </button>
        <button onClick={() => rest.onNewEntry(folder.id)} className="rounded p-0.5 opacity-0 hover:bg-ink-700 group-hover:opacity-100"><Plus size={13} /></button>
        <button onClick={() => setMenu(!menu)} className="rounded p-0.5 opacity-0 hover:bg-ink-700 group-hover:opacity-100"><MoreHorizontal size={13} /></button>
        {menu && (
          <div className="absolute right-0 top-7 z-20 w-40 rounded-lg border border-ink-700 bg-ink-850 p-1 shadow-xl" onMouseLeave={() => setMenu(false)}>
            <MenuItem icon={<FolderPlus size={14} />} onClick={() => { setMenu(false); rest.onNewFolder(folder.id) }}>Subcarpeta</MenuItem>
            <MenuItem icon={<Pencil size={14} />} onClick={() => {
              setMenu(false)
              const n = prompt('Nuevo nombre', folder.name)
              if (n?.trim()) db.folders.update(folder.id, { name: n.trim() })
            }}>Renombrar</MenuItem>
            <MenuItem icon={<Trash2 size={14} />} danger onClick={() => {
              setMenu(false)
              if (confirm(`¿Borrar la carpeta "${folder.name}"? Su contenido sube un nivel.`)) deleteFolder(folder.id)
            }}>Borrar</MenuItem>
          </div>
        )}
      </div>
      {open && <Tree parentId={folder.id} depth={depth + 1} {...rest} />}
    </div>
  )
}

function MenuItem({ icon, children, onClick, danger }: { icon: React.ReactNode; children: React.ReactNode; onClick: () => void; danger?: boolean }) {
  return (
    <button onClick={onClick} className={`flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-sm ${danger ? 'text-red-400 hover:bg-red-500/15' : 'hover:bg-ink-800'}`}>
      {icon}{children}
    </button>
  )
}
