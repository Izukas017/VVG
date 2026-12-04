import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft, ChevronDown, ChevronRight, Compass, FolderPlus, Home, Menu, MoreHorizontal, Pencil, Plus, Search, Trash2, X,
} from 'lucide-react'
import { createEntry, createFolder, db, deleteFolder, TYPE_META, touchedThisSession } from '../db'
import type { Entry, EntryType, Folder } from '../types'
import { TypeMark } from '../components/TypeIcon'
import { SearchPalette } from '../components/SearchPalette'
import { TabRail } from '../components/TabRail'

export function WorldLayout() {
  const { worldId = '', entryId } = useParams()
  const [params] = useSearchParams()
  const location = useLocation()
  const world = useLiveQuery(() => db.worlds.get(worldId), [worldId])
  const folders = useLiveQuery(() => db.folders.where('worldId').equals(worldId).sortBy('order'), [worldId]) ?? []
  const entries = useLiveQuery(() => db.entries.where('worldId').equals(worldId).toArray(), [worldId]) ?? []
  const [search, setSearch] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearch(s => !s) }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])
  useEffect(() => setDrawer(false), [location.pathname, location.search])

  if (world === undefined) return null
  if (world === null) return (
    <div className="grid h-full place-items-center bg-sienna p-6">
      <div className="leaf p-8 text-center">
        <p className="mb-4 font-serif text-lg">Este mundo no existe o se ha borrado.</p>
        <Link to="/" className="btn btn-primary">Volver a tus mundos</Link>
      </div>
    </div>
  )

  // La división actual decide el color del cartón
  const current: EntryType | 'all' = entryId
    ? (entries.find(e => e.id === entryId)?.type ?? 'all')
    : (location.pathname.endsWith('/explore') && (params.get('type') as EntryType)) || 'all'
  const board = current === 'all' ? 'var(--color-sienna)' : TYPE_META[current].color

  const newEntry = async (folderId: string | null = null) => navigate(`/w/${worldId}/e/${await createEntry(worldId, { folderId })}`)
  const newFolder = async (parentId: string | null = null) => {
    const n = prompt('Nombre de la carpeta')
    if (n?.trim()) await createFolder(worldId, n.trim(), parentId)
  }
  const move = (id: string, kind: 'entry' | 'folder', target: string | null) => {
    if (kind === 'entry') db.entries.update(id, { folderId: target })
    else if (id !== target && !isDescendant(folders, target, id)) db.folders.update(id, { parentId: target })
  }

  const navItem = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2.5 px-3 py-1.5 text-[14px] ${isActive ? 'bg-spine-2 text-spine-text' : 'text-spine-mute hover:bg-spine-2 hover:text-spine-text'}`

  const spine = (
    <aside className="spine flex h-full w-72 shrink-0 flex-col bg-spine text-spine-text">
      <div className="border-b border-spine-2 px-4 pb-4 pt-3">
        <Link to="/" className="label mb-3 flex items-center gap-1.5 text-spine-mute hover:text-spine-text">
          <ArrowLeft size={12} aria-hidden /> Tus mundos
        </Link>
        <h1 className="cond line-clamp-2 text-[26px] font-bold uppercase leading-none tracking-[0.01em]">{world.name}</h1>
        <p className="label mt-1.5 text-spine-mute">{entries.length} entradas · {folders.length} carpetas</p>
        <button onClick={() => newEntry()} className="btn btn-primary mt-4 w-full"><Plus size={15} aria-hidden /> Nueva entrada</button>
      </div>
      <nav className="space-y-px py-2" aria-label="Mundo">
        <button onClick={() => setSearch(true)} className="flex w-full items-center gap-2.5 px-3 py-1.5 text-[14px] text-spine-mute hover:bg-spine-2 hover:text-spine-text">
          <Search size={16} aria-hidden /> Buscar
          <kbd className="label ml-auto border border-spine-mute/40 px-1.5 text-[10px]">Ctrl K</kbd>
        </button>
        <NavLink end to={`/w/${worldId}`} className={navItem}><Home size={16} aria-hidden /> Índice</NavLink>
        <NavLink to={`/w/${worldId}/explore`} className={navItem}><Compass size={16} aria-hidden /> Explorar</NavLink>
      </nav>
      <div className="flex items-center justify-between border-t border-spine-2 px-3 pb-1 pt-3">
        <h2 className="label text-spine-mute">Documentos</h2>
        <div className="flex">
          <button title="Nueva carpeta" aria-label="Nueva carpeta" onClick={() => newFolder()} className="p-1 text-spine-mute hover:text-spine-text"><FolderPlus size={15} /></button>
          <button title="Nueva entrada" aria-label="Nueva entrada suelta" onClick={() => newEntry()} className="p-1 text-spine-mute hover:text-spine-text"><Plus size={15} /></button>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto pb-6"
        onDragOver={e => e.preventDefault()}
        onDrop={e => { const d = readDrag(e); if (d) move(d.id, d.kind, null) }}>
        <Tree worldId={worldId} parentId={null} folders={folders} entries={entries} depth={0}
          onNewEntry={newEntry} onNewFolder={newFolder} onMove={move} />
        {entries.length === 0 && folders.length === 0 && (
          <p className="px-4 py-3 font-serif text-[15px] italic text-spine-mute">Aún no hay nada. Crea una entrada o una carpeta.</p>
        )}
      </div>
    </aside>
  )

  return (
    <div className="flex h-full" style={{ ['--board' as string]: board }}>
      <div className="hidden lg:flex">{spine}</div>
      {drawer && (
        <div className="fixed inset-0 z-30 flex lg:hidden">
          {spine}
          <button aria-label="Cerrar menú" className="flex-1 bg-ink/50" onClick={() => setDrawer(false)} />
        </div>
      )}
      <main className="flex min-w-0 flex-1 flex-col" style={{ background: board }}>
        <div className="flex items-center gap-2 bg-spine px-2 py-1.5 lg:hidden">
          <button aria-label="Abrir menú" onClick={() => setDrawer(true)} className="p-2 text-spine-text">{drawer ? <X size={20} /> : <Menu size={20} />}</button>
          <span className="cond truncate text-lg font-bold uppercase text-spine-text">{world.name}</span>
          <button aria-label="Buscar" onClick={() => setSearch(true)} className="ml-auto p-2 text-spine-text"><Search size={18} /></button>
        </div>
        <div className="md:hidden"><TabRail worldId={worldId} entries={entries} current={current} vertical={false} /></div>
        <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-5 lg:p-7">
          <Outlet />
        </div>
      </main>
      <div className="hidden md:block"><TabRail worldId={worldId} entries={entries} current={current} /></div>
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

type TreeProps = {
  worldId: string; folders: Folder[]; entries: Entry[]; depth: number
  onNewEntry: (f: string | null) => void; onNewFolder: (p: string | null) => void
  onMove: (id: string, kind: 'entry' | 'folder', target: string | null) => void
}

function Tree({ parentId, ...p }: TreeProps & { parentId: string | null }) {
  const subs = p.folders.filter(f => f.parentId === parentId)
  const items = p.entries.filter(e => e.folderId === parentId).sort((a, b) => a.title.localeCompare(b.title))
  return (
    <>
      {subs.map(f => <FolderNode key={f.id} {...p} folder={f} />)}
      {items.map(e => (
        <NavLink key={e.id} to={`/w/${p.worldId}/e/${e.id}`} draggable
          onDragStart={ev => ev.dataTransfer.setData('application/x-vvg', JSON.stringify({ id: e.id, kind: 'entry' }))}
          style={{ paddingLeft: 14 + p.depth * 14 }}
          className={({ isActive }) => `flex items-center gap-2.5 py-1 pr-3 text-[14px] ${isActive ? 'bg-leaf font-medium text-ink' : 'text-spine-text/85 hover:bg-spine-2'}`}>
          {({ isActive }) => (
            <>
              <TypeMark type={e.type} size={9} className={isActive ? '' : 'border-spine'} />
              <span className="truncate">{e.title || 'Sin título'}</span>
              {touchedThisSession.has(e.id) && (
                <span title="Editada en esta sesión" aria-label="editada en esta sesión"
                  className={`ml-auto h-[7px] w-[7px] shrink-0 rounded-full ${isActive ? 'bg-ink' : 'bg-spine-mute'}`} />
              )}
            </>
          )}
        </NavLink>
      ))}
    </>
  )
}

function FolderNode({ folder, ...p }: TreeProps & { folder: Folder }) {
  const [open, setOpen] = useState(true)
  const [menu, setMenu] = useState(false)
  const [over, setOver] = useState(false)
  return (
    <div>
      <div draggable
        onDragStart={ev => { ev.stopPropagation(); ev.dataTransfer.setData('application/x-vvg', JSON.stringify({ id: folder.id, kind: 'folder' })) }}
        onDragOver={e => { e.preventDefault(); e.stopPropagation(); setOver(true) }}
        onDragLeave={() => setOver(false)}
        onDrop={e => { setOver(false); const d = readDrag(e); if (d) { p.onMove(d.id, d.kind, folder.id); setOpen(true) } }}
        style={{ paddingLeft: 8 + p.depth * 14 }}
        className={`group relative flex items-center gap-1 py-1 pr-1.5 text-[14px] text-spine-text hover:bg-spine-2 ${over ? 'outline outline-2 -outline-offset-2 outline-chrome' : ''}`}>
        <button onClick={() => setOpen(!open)} aria-expanded={open} className="flex min-w-0 flex-1 items-center gap-1.5">
          {open ? <ChevronDown size={14} aria-hidden /> : <ChevronRight size={14} aria-hidden />}
          <span className="cond truncate text-[14px] font-semibold uppercase tracking-[0.03em]">{folder.name}</span>
        </button>
        <button aria-label={`Nueva entrada en ${folder.name}`} onClick={() => p.onNewEntry(folder.id)} className="p-0.5 text-spine-mute opacity-0 hover:text-spine-text group-hover:opacity-100 focus-visible:opacity-100"><Plus size={14} /></button>
        <button aria-label={`Opciones de ${folder.name}`} onClick={() => setMenu(!menu)} className="p-0.5 text-spine-mute opacity-0 hover:text-spine-text group-hover:opacity-100 focus-visible:opacity-100"><MoreHorizontal size={14} /></button>
        {menu && (
          <div role="menu" className="leaf absolute right-1 top-7 z-20 w-44 p-1 text-ink" onMouseLeave={() => setMenu(false)}>
            <MenuItem icon={<FolderPlus size={14} />} onClick={() => { setMenu(false); p.onNewFolder(folder.id) }}>Subcarpeta</MenuItem>
            <MenuItem icon={<Pencil size={14} />} onClick={() => {
              setMenu(false)
              const n = prompt('Nuevo nombre', folder.name)
              if (n?.trim()) db.folders.update(folder.id, { name: n.trim() })
            }}>Renombrar</MenuItem>
            <MenuItem icon={<Trash2 size={14} />} danger onClick={() => {
              setMenu(false)
              if (confirm(`¿Borrar la carpeta "${folder.name}"? Su contenido sube un nivel; no se borra ninguna entrada.`)) deleteFolder(folder.id)
            }}>Borrar carpeta</MenuItem>
          </div>
        )}
      </div>
      {open && <Tree parentId={folder.id} {...p} depth={p.depth + 1} />}
    </div>
  )
}

function MenuItem({ icon, children, onClick, danger }: { icon: React.ReactNode; children: React.ReactNode; onClick: () => void; danger?: boolean }) {
  return (
    <button role="menuitem" onClick={onClick} className={`flex w-full items-center gap-2 px-2 py-1.5 text-left text-[14px] ${danger ? 'text-vermilion hover:bg-vermilion hover:text-leaf' : 'hover:bg-leaf-2'}`}>
      {icon}{children}
    </button>
  )
}
