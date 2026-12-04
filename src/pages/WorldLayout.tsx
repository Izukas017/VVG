import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft, CalendarRange, Dices, GitFork, LayoutDashboard, Network, Settings, Star, Swords, ChevronDown, Map as MapIcon, ChevronRight, Compass, FolderPlus, Home, Menu, MoreHorizontal, Pencil, Plus, Search, Trash2, X,
} from 'lucide-react'
import { createFolder, db, deleteFolder, touchedThisSession } from '../db'
import type { Entry, Folder } from '../types'
import { TypeIcon } from '../components/TypeIcon'
import { SearchPalette } from '../components/SearchPalette'
import { mapmakerUrl } from '../maps'
import { NewEntryDialog } from '../components/NewEntryDialog'
import { pushIfLinked, remoteIsNewer } from '../sync'
import { replaceWorld, type WorldFile } from '../db'

export function WorldLayout() {
  const { worldId = '' } = useParams()
  const location = useLocation()
  const world = useLiveQuery(() => db.worlds.get(worldId), [worldId])
  const foldersQ = useLiveQuery(() => db.folders.where('worldId').equals(worldId).sortBy('order'), [worldId])
  const entriesQ = useLiveQuery(() => db.entries.where('worldId').equals(worldId).toArray(), [worldId])
  const folders = foldersQ ?? []
  const entries = entriesQ ?? []
  const [search, setSearch] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const [toolsOpen, setToolsOpen] = useState(() => localStorage.getItem('vvg-tools-open') !== '0')
  useEffect(() => { localStorage.setItem('vvg-tools-open', toolsOpen ? '1' : '0') }, [toolsOpen])
  const trashCount = useLiveQuery(() => db.trash.where('worldId').equals(worldId).count(), [worldId]) ?? 0
  const boardsQ = useLiveQuery(() => db.boards.where('worldId').equals(worldId).toArray(), [worldId])
  const [creating, setCreating] = useState<{ folderId: string | null } | null>(null)
  const navigate = useNavigate()

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearch(s => !s) }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])
  useEffect(() => setDrawer(false), [location.pathname, location.search])

  // Sincronización: guarda en el archivo vinculado 1,5 s después del último cambio.
  // La firma no incluye world.updatedAt, que el propio guardado actualiza.
  const signature = world && foldersQ && entriesQ && boardsQ ? JSON.stringify([world.name, world.description, world.cover?.length, world.calendar, world.templates?.length,
    folders.map(f => [f.id, f.name, f.parentId]), entries.length, Math.max(0, ...entries.map(e => e.updatedAt)),
    boardsQ?.length, Math.max(0, ...(boardsQ ?? []).map(b => b.updatedAt))]) : ''
  const [remote, setRemote] = useState<WorldFile | null>(null)
  const firstSig = useRef<string | null>(null)
  useEffect(() => { firstSig.current = null; setRemote(null) }, [worldId])
  useEffect(() => {
    if (!signature) return
    if (firstSig.current === null) { firstSig.current = signature; remoteIsNewer(worldId).then(d => setRemote(d || null)); return }
    if (signature === firstSig.current || remote) return
    const t = window.setTimeout(() => pushIfLinked(worldId), 1500)
    return () => window.clearTimeout(t)
  }, [signature, worldId, remote])

  const pinned = entries.filter(e => e.pinned).sort((a, b) => a.title.localeCompare(b.title))
  if (world === undefined) return null
  if (world === null) return (
    <div className="grid h-full place-items-center p-6">
      <div className="panel rounded-xl p-8 text-center">
        <p className="mb-4 text-[18px] text-parch-2">Este mundo no existe o se ha borrado.</p>
        <Link to="/" className="btn btn-gold">Volver a tus mundos</Link>
      </div>
    </div>
  )

  const newEntry = (folderId: string | null = null) => setCreating({ folderId })
  const newFolder = async (parentId: string | null = null) => {
    const n = prompt('Nombre de la carpeta')
    if (n?.trim()) await createFolder(worldId, n.trim(), parentId)
  }
  const move = (id: string, kind: 'entry' | 'folder', target: string | null) => {
    if (kind === 'entry') db.entries.update(id, { folderId: target })
    else if (id !== target && !isDescendant(folders, target, id)) db.folders.update(id, { parentId: target })
  }

  const navItem = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 rounded-md px-3 py-1.5 text-[15px] transition-colors ${isActive ? 'bg-night-3 text-gold-2' : 'text-mute hover:bg-night-3 hover:text-parch'}`

  const sidebar = (
    <aside className="flex h-full w-72 shrink-0 flex-col border-r border-bronze bg-night-2">
      <div className="px-4 pb-4 pt-4">
        <Link to="/" className="mb-4 flex items-center gap-1.5 text-[13px] text-dim hover:text-parch">
          <ArrowLeft size={14} aria-hidden /> Tus mundos
        </Link>
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 shrink-0 overflow-hidden rounded-md border border-bronze-2 bg-night-3">
            {world.cover
              ? <img src={world.cover} alt="" className="h-full w-full object-cover" />
              : <span className="display grid h-full place-items-center text-[22px] text-gold">{world.name.charAt(0)}</span>}
          </div>
          <div className="min-w-0">
            <h1 className="display line-clamp-2 text-[19px] leading-tight text-parch">{world.name}</h1>
            <p className="text-[13px] text-dim">{entries.length} entradas</p>
          </div>
        </div>
        <button onClick={() => newEntry()} className="btn btn-gold mt-4 w-full"><Plus size={16} aria-hidden /> Nueva entrada</button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-4">
      <nav className="space-y-0.5" aria-label="Mundo">
        <button onClick={() => setSearch(true)} className="flex w-full items-center gap-3 rounded-md px-3 py-1.5 text-[15px] text-mute hover:bg-night-3 hover:text-parch">
          <Search size={17} aria-hidden /> Buscar
          <kbd className="ml-auto rounded border border-bronze-2 px-1.5 text-[11px] text-dim">Ctrl K</kbd>
        </button>
        <NavLink end to={`/w/${worldId}`} className={navItem}><Home size={17} aria-hidden /> Portada</NavLink>
        <NavLink to={`/w/${worldId}/explore`} className={navItem}><Compass size={17} aria-hidden /> Explorar</NavLink>
      </nav>
      <button onClick={() => setToolsOpen(o => !o)} aria-expanded={toolsOpen} className="mt-3 flex w-full items-center gap-1 px-3 pb-1 text-[13px] font-medium text-dim hover:text-parch">
        {toolsOpen ? <ChevronDown size={13} aria-hidden /> : <ChevronRight size={13} aria-hidden />} Vistas y herramientas
      </button>
      {toolsOpen && (
        <nav className="space-y-0.5" aria-label="Vistas y herramientas">
          <NavLink to={`/w/${worldId}/timeline`} className={navItem}><CalendarRange size={17} aria-hidden /> Línea temporal</NavLink>
          <NavLink to={`/w/${worldId}/graph`} className={navItem}><Network size={17} aria-hidden /> Grafo</NavLink>
          <NavLink to={`/w/${worldId}/family`} className={navItem}><GitFork size={17} aria-hidden /> Árbol genealógico</NavLink>
          <NavLink to={`/w/${worldId}/boards`} className={({ isActive }) => navItem({ isActive: isActive || location.pathname.includes('/board/') })}><LayoutDashboard size={17} aria-hidden /> Tableros</NavLink>
          <NavLink to={`/w/${worldId}/sessions`} className={navItem}><Dices size={17} aria-hidden /> Sesiones</NavLink>
          <NavLink to={`/w/${worldId}/tools`} className={navItem}><Swords size={17} aria-hidden /> Mesa: dados y combate</NavLink>
          <a href={mapmakerUrl({ returnHash: location.pathname })} className={navItem({ isActive: false })}><MapIcon size={17} aria-hidden /> Gato MapMaker</a>
        </nav>
      )}
      {pinned.length > 0 && (
        <>
          <h2 className="mt-3 flex items-center gap-1.5 px-3 pb-1 text-[13px] font-medium text-dim"><Star size={12} aria-hidden /> Favoritas</h2>
          {pinned.map(e => (
            <NavLink key={e.id} to={`/w/${worldId}/e/${e.id}`}
              className={({ isActive }) => `flex items-center gap-2.5 rounded-md px-3 py-1.5 text-[15px] transition-colors ${isActive ? 'bg-night-3 text-gold-2' : 'text-parch-2 hover:bg-night-3 hover:text-parch'}`}>
              <TypeIcon type={e.type} size={15} className="opacity-70" /><span className="truncate">{e.title || 'Sin título'}</span>
            </NavLink>
          ))}
        </>
      )}
      <div className="mx-2 mt-3 gilt-rule opacity-60" />
      <div className="flex items-center justify-between px-2 pb-1 pt-3">
        <h2 className="text-[13px] font-medium text-dim">Documentos</h2>
        <div className="flex">
          <button title="Nueva carpeta" aria-label="Nueva carpeta" onClick={() => newFolder()} className="rounded p-1 text-dim hover:bg-night-3 hover:text-parch"><FolderPlus size={16} /></button>
          <button title="Nueva entrada" aria-label="Nueva entrada suelta" onClick={() => newEntry()} className="rounded p-1 text-dim hover:bg-night-3 hover:text-parch"><Plus size={16} /></button>
        </div>
      </div>
      <div className="min-h-24"
        onDragOver={e => e.preventDefault()}
        onDrop={e => { const d = readDrag(e); if (d) move(d.id, d.kind, null) }}>
        <Tree worldId={worldId} parentId={null} folders={folders} entries={entries} depth={0}
          onNewEntry={newEntry} onNewFolder={newFolder} onMove={move} />
        {entries.length === 0 && folders.length === 0 && (
          <p className="px-3 py-3 text-[15px] italic text-dim">Aún no hay nada. Crea una entrada o una carpeta.</p>
        )}
      </div>
      </div>
      <nav aria-label="Mundo: ajustes" className="flex gap-1 border-t border-bronze p-2">
        <NavLink to={`/w/${worldId}/settings`} className={({ isActive }) => `${navItem({ isActive })} flex-1`}><Settings size={16} aria-hidden /> Ajustes y compartir</NavLink>
        <NavLink to={`/w/${worldId}/trash`} title="Papelera" aria-label={`Papelera${trashCount ? `, ${trashCount}` : ''}`} className={navItem}>
          <Trash2 size={16} aria-hidden />{trashCount > 0 && <span className="text-[12px] tabular-nums">{trashCount}</span>}
        </NavLink>
      </nav>
    </aside>
  )

  return (
    <div className="flex h-full">
      <div className="hidden lg:flex">{sidebar}</div>
      {drawer && (
        <div className="safe-top fixed inset-0 z-30 flex bg-night-2 lg:hidden [&>aside]:max-w-[85vw]">
          {sidebar}
          <button aria-label="Cerrar menú" className="flex flex-1 items-start justify-center bg-black/60 pt-4 text-parch" onClick={() => setDrawer(false)}><X size={22} aria-hidden /></button>
        </div>
      )}
      <main className="flex min-w-0 flex-1 flex-col">
        <div className="safe-top flex items-center gap-1 border-b border-bronze bg-night-2 px-2 py-1.5 lg:hidden">
          <Link to="/" aria-label="Tus mundos" className="rounded p-2 text-dim"><ArrowLeft size={19} /></Link>
          <span className="display min-w-0 flex-1 truncate text-[18px]">{world.name}</span>
          <button aria-label="Buscar" onClick={() => setSearch(true)} className="rounded p-2 text-parch"><Search size={19} /></button>
        </div>
        {remote && (
          <div role="alert" className="flex flex-wrap items-center gap-3 border-b border-gold-deep/60 bg-gold/10 px-4 py-2 text-[15px] text-gold-2">
            El archivo vinculado tiene una versión más nueva de este mundo (editada en otro equipo).
            <button className="btn btn-gold py-1" onClick={async () => { await replaceWorld(remote); firstSig.current = null; setRemote(null) }}>Cargarla</button>
            <button className="btn btn-ghost py-1" onClick={() => setRemote(null)}>Seguir con esta</button>
          </div>
        )}
        <div key={location.pathname} className="page-in min-h-0 flex-1 overflow-y-auto">
          <Outlet />
        </div>
        <nav aria-label="Navegación principal" className="safe-bottom grid grid-cols-5 border-t border-bronze bg-night-2 lg:hidden">
          {[
            { to: `/w/${worldId}`, end: true, icon: <Home size={20} />, label: 'Portada' },
            { to: `/w/${worldId}/explore`, icon: <Compass size={20} />, label: 'Explorar' },
          ].map(i => (
            <NavLink key={i.to} to={i.to} end={i.end} className={({ isActive }) => `flex flex-col items-center gap-0.5 py-2 text-[11px] ${isActive ? 'text-gold-2' : 'text-dim'}`}>{i.icon}{i.label}</NavLink>
          ))}
          <button onClick={() => newEntry()} aria-label="Nueva entrada" className="flex flex-col items-center justify-center py-1.5">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-gold text-night shadow-[0_4px_16px_-4px_rgb(214_177_106/0.6)]"><Plus size={22} /></span>
          </button>
          <NavLink to={`/w/${worldId}/tools`} className={({ isActive }) => `flex flex-col items-center gap-0.5 py-2 text-[11px] ${isActive ? 'text-gold-2' : 'text-dim'}`}><Swords size={20} />Mesa</NavLink>
          <button onClick={() => setDrawer(true)} aria-expanded={drawer} className="flex flex-col items-center gap-0.5 py-2 text-[11px] text-dim"><Menu size={20} />Menú</button>
        </nav>
      </main>
      <SearchPalette worldId={worldId} open={search} onClose={() => setSearch(false)} />
      <NewEntryDialog world={world} folderId={creating?.folderId ?? null} open={!!creating} onClose={() => setCreating(null)} />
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
          style={{ paddingLeft: 12 + p.depth * 14 }}
          className={({ isActive }) => `flex items-center gap-2.5 rounded-md py-1.5 pr-3 text-[15px] transition-colors ${isActive ? 'bg-night-3 text-gold-2' : 'text-parch-2 hover:bg-night-3 hover:text-parch'}`}>
          <TypeIcon type={e.type} size={15} className="opacity-70" />
          <span className="truncate">{e.title || 'Sin título'}</span>
          {touchedThisSession.has(e.id) && (
            <span title="Editada en esta sesión" aria-label="editada en esta sesión" className="ml-auto h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />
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
        style={{ paddingLeft: 6 + p.depth * 14 }}
        className={`group relative flex items-center gap-1 rounded-md py-1.5 pr-1.5 text-[15px] text-parch hover:bg-night-3 ${over ? 'outline outline-1 -outline-offset-1 outline-gold' : ''}`}>
        <button onClick={() => setOpen(!open)} aria-expanded={open} className="flex min-w-0 flex-1 items-center gap-1.5">
          {open ? <ChevronDown size={14} aria-hidden /> : <ChevronRight size={14} aria-hidden />}
          <span className="truncate font-medium">{folder.name}</span>
        </button>
        <button aria-label={`Nueva entrada en ${folder.name}`} onClick={() => p.onNewEntry(folder.id)} className="p-0.5 text-dim opacity-0 hover:text-parch group-hover:opacity-100 focus-visible:opacity-100"><Plus size={14} /></button>
        <button aria-label={`Opciones de ${folder.name}`} onClick={() => setMenu(!menu)} className="p-0.5 text-dim opacity-0 hover:text-parch group-hover:opacity-100 focus-visible:opacity-100"><MoreHorizontal size={14} /></button>
        {menu && (
          <div role="menu" className="panel absolute right-1 top-8 z-20 w-48 rounded-lg p-1" onMouseLeave={() => setMenu(false)}>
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
    <button role="menuitem" onClick={onClick} className={`flex w-full items-center gap-2 rounded px-2.5 py-1.5 text-left text-[15px] ${danger ? 'text-blood hover:bg-blood/10' : 'text-parch-2 hover:bg-night-3 hover:text-parch'}`}>
      {icon}{children}
    </button>
  )
}
