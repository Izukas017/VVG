import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Download,
  FilePlus,
  FolderOpen,
  Grid,
  Magnet,
  Map as MapIcon,
  PanelLeft,
  PanelRight,
  PlusSquare,
  Redo2,
  Save,
  Settings,
  Share,
  Smartphone,
  Sun,
  Undo2,
  LayoutGrid,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { saveProjectJson } from '../engine/exporter';
import { usePwaInstall } from '../hooks/usePwaInstall';
import { saveCurrentMapNow, useMapStore } from '../store/useMapStore';
import { useUiPrefs } from '../store/useUiPrefs';
import type { MapDocument } from '../types/map';

interface TopBarProps {
  onOpenNewDialog: () => void;
  onOpenExportDialog: () => void;
  onOpenSettingsDialog: () => void;
  onOpenLibrary: () => void;
  returnTo?: string | null; // ruta de VVG a la que volver
}

export function TopBar({
  onOpenNewDialog,
  onOpenExportDialog,
  onOpenSettingsDialog,
  onOpenLibrary,
  returnTo,
}: TopBarProps) {
  const doc = useMapStore((s) => s.doc);
  const appVariant = useUiPrefs((s) => s.appVariant);
  const setPrefs = useUiPrefs((s) => s.setPrefs);
  const leftPanelOpen = useUiPrefs((s) => s.leftPanelOpen);
  const toggleLeftPanel = useUiPrefs((s) => s.toggleLeftPanel);
  const rightPanelOpen = useUiPrefs((s) => s.rightPanelOpen);
  const toggleRightPanel = useUiPrefs((s) => s.toggleRightPanel);
  const pastCount = useMapStore((s) => s.past.length);
  const futureCount = useMapStore((s) => s.future.length);
  const zoom = useMapStore((s) => s.zoom);
  const panX = useMapStore((s) => s.panX);
  const panY = useMapStore((s) => s.panY);

  const undo = useMapStore((s) => s.undo);
  const redo = useMapStore((s) => s.redo);
  const loadPreset = useMapStore((s) => s.loadPreset);
  const loadDocument = useMapStore((s) => s.loadDocument);
  const setMapName = useMapStore((s) => s.setMapName);
  const toggleLayer = useMapStore((s) => s.toggleLayer);
  const updateGrid = useMapStore((s) => s.updateGrid);
  const setViewport = useMapStore((s) => s.setViewport);

  const [menuOpen, setMenuOpen] = useState<'brand' | 'file' | 'presets' | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { canInstall, showIosGuide, setShowIosGuide, triggerInstall } = usePwaInstall();

  const handleOpenFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as MapDocument;
        if (parsed && Array.isArray(parsed.levels) && parsed.width > 0) {
          loadDocument(parsed);
        }
      } catch {
        alert('No se pudo leer el archivo .ddraft.json');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <header className="topbar">
      <div className="topbar-group">
        {returnTo && (
          <a
            href={returnTo}
            className="topbar-btn primary"
            title="Guarda el mapa y vuelve a tu mundo en VVG"
            onClick={async (e) => {
              e.preventDefault();
              await saveCurrentMapNow();
              window.location.href = returnTo;
            }}
            style={{ textDecoration: 'none' }}
          >
            <ArrowLeft size={14} /> VVG
          </a>
        )}
        <div className="dropdown-wrap">
          <button
            type="button"
            className="brand-mark brand-switcher"
            onClick={() => setMenuOpen(menuOpen === 'brand' ? null : 'brand')}
            title="Cambiar estilo / variante (Gato MapMaker o CyberGato MapMaker)"
            aria-expanded={menuOpen === 'brand'}
          >
            <div className="brand-badge">{appVariant === 'cybergato' ? 'CG' : 'G'}</div>
            <span className="brand-title">
              {appVariant === 'cybergato' ? 'CyberGato MapMaker' : 'Gato MapMaker'}
            </span>
            <span style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 500 }}>v0.8.2</span>
            <ChevronDown size={13} style={{ color: 'var(--text-muted)' }} />
          </button>
          {menuOpen === 'brand' && (
            <div className="dropdown-menu" style={{ minWidth: 230 }} onMouseLeave={() => setMenuOpen(null)}>
              <button
                type="button"
                className="dropdown-item"
                onClick={() => {
                  setPrefs({ appVariant: 'gato' });
                  setMenuOpen(null);
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="variant-dot variant-dot-gato" />
                  <span>
                    <b>Gato MapMaker</b>
                    <span style={{ display: 'block', fontSize: 10, color: 'var(--text-muted)' }}>
                      Estudio clásico · Ámbar
                    </span>
                  </span>
                </span>
                {appVariant === 'gato' && <Check size={14} style={{ color: 'var(--accent)' }} />}
              </button>
              <button
                type="button"
                className="dropdown-item"
                onClick={() => {
                  setPrefs({ appVariant: 'cybergato' });
                  setMenuOpen(null);
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="variant-dot variant-dot-cyber" />
                  <span>
                    <b>CyberGato MapMaker</b>
                    <span style={{ display: 'block', fontSize: 10, color: 'var(--text-muted)' }}>
                      Cyberpunk · Neón Morado
                    </span>
                  </span>
                </span>
                {appVariant === 'cybergato' && <Check size={14} style={{ color: 'var(--accent)' }} />}
              </button>
            </div>
          )}
        </div>

        {menuOpen && (
          <div
            className="dropdown-clickaway"
            onClick={() => setMenuOpen(null)}
            aria-hidden="true"
          />
        )}

        <button className="topbar-btn" onClick={onOpenLibrary} title="Mis mapas: abrir, descargar o borrar">
          <LayoutGrid size={14} />
          <span className="topbar-label">Menú</span>
        </button>

        <div className="dropdown-wrap">
          <button
            className="topbar-btn"
            onClick={() => setMenuOpen(menuOpen === 'file' ? null : 'file')}
          >
            Archivo
          </button>
          {menuOpen === 'file' && (
            <div className="dropdown-menu" onMouseLeave={() => setMenuOpen(null)}>
              <button
                className="dropdown-item"
                onClick={() => {
                  setMenuOpen(null);
                  onOpenLibrary();
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <LayoutGrid size={14} /> Mis mapas...
                </span>
              </button>
              <button
                className="dropdown-item"
                onClick={() => {
                  setMenuOpen(null);
                  onOpenNewDialog();
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <FilePlus size={14} /> Nuevo mapa...
                </span>
              </button>
              <button
                className="dropdown-item"
                onClick={() => {
                  setMenuOpen(null);
                  fileInputRef.current?.click();
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <FolderOpen size={14} /> Abrir proyecto (.ddraft.json)
                </span>
              </button>
              <button
                className="dropdown-item"
                onClick={() => {
                  setMenuOpen(null);
                  saveProjectJson(doc);
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Save size={14} /> Guardar proyecto
                </span>
              </button>
              <div className="dropdown-sep" />
              <button
                className="dropdown-item"
                onClick={() => {
                  setMenuOpen(null);
                  onOpenExportDialog();
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Download size={14} /> Exportar PNG / WebP / VTT
                </span>
              </button>
            </div>
          )}
        </div>

        <div className="dropdown-wrap">
          <button
            className="topbar-btn"
            onClick={() => setMenuOpen(menuOpen === 'presets' ? null : 'presets')}
          >
            <MapIcon size={14} />
            Plantillas
          </button>
          {menuOpen === 'presets' && (
            <div className="dropdown-menu" onMouseLeave={() => setMenuOpen(null)}>
              <button
                className="dropdown-item"
                onClick={() => {
                  loadPreset('sanctuary');
                  setMenuOpen(null);
                }}
              >
                Santuario del Patio (Templo)
              </button>
              <button
                className="dropdown-item"
                onClick={() => {
                  loadPreset('quarter');
                  setMenuOpen(null);
                }}
              >
                Barrio Empedrado (Ciudad)
              </button>
              <div className="dropdown-sep" />
              <button
                className="dropdown-item"
                onClick={() => {
                  loadPreset('blank');
                  setMenuOpen(null);
                }}
              >
                Lienzo en blanco (Hierba)
              </button>
            </div>
          )}
        </div>

        <div className="topbar-sep" />

        <button
          className="topbar-btn"
          onClick={undo}
          disabled={pastCount === 0}
          title="Deshacer (Ctrl+Z)"
          aria-label="Deshacer"
        >
          <Undo2 size={14} />
        </button>
        <button
          className="topbar-btn"
          onClick={redo}
          disabled={futureCount === 0}
          title="Rehacer (Ctrl+Y)"
          aria-label="Rehacer"
        >
          <Redo2 size={14} />
        </button>

        <div className="topbar-sep" />

        <input
          type="text"
          value={doc.name}
          onChange={(e) => setMapName(e.target.value)}
          aria-label="Nombre del mapa"
          style={{ width: 170, fontWeight: 500 }}
        />
      </div>

      <div className="topbar-group">
        <button
          className={`topbar-btn ${doc.layers.grid ? 'active' : ''}`}
          onClick={() => toggleLayer('grid')}
          title="Mostrar u ocultar cuadrícula"
        >
          <Grid size={14} />
          Grilla
        </button>

        <button
          className={`topbar-btn ${doc.grid.snap ? 'active' : ''}`}
          onClick={() => updateGrid({ snap: !doc.grid.snap })}
          title="Seguir o no seguir la cuadrícula (S)"
        >
          <Magnet size={14} />
          Seguir
        </button>

        <button
          className={`topbar-btn ${doc.layers.lighting ? 'active' : ''}`}
          onClick={() => toggleLayer('lighting')}
          title="Activar o desactivar iluminación dinámica"
        >
          <Sun size={14} />
          Luces
        </button>

        <div className="topbar-sep" />

        <button
          className="topbar-btn"
          onClick={() => setViewport(Math.max(0.2, zoom / 1.15), panX, panY)}
          aria-label="Alejar"
        >
          <ZoomOut size={14} />
        </button>
        <span style={{ fontSize: 11, fontFamily: 'var(--font-mono)', minWidth: 38, textAlign: 'center' }}>
          {Math.round(zoom * 100)}%
        </span>
        <button
          className="topbar-btn"
          onClick={() => setViewport(Math.min(3.5, zoom * 1.15), panX, panY)}
          aria-label="Acercar"
        >
          <ZoomIn size={14} />
        </button>

        <div className="topbar-sep" />

        <button
          className={`topbar-btn ${leftPanelOpen ? 'active' : ''}`}
          onClick={toggleLeftPanel}
          title="Abrir o cerrar panel izquierdo (Herramientas)"
        >
          <PanelLeft size={14} />
          Panel Izq.
        </button>

        <button
          className={`topbar-btn ${rightPanelOpen ? 'active' : ''}`}
          onClick={toggleRightPanel}
          title="Abrir o cerrar panel derecho (Inspector)"
        >
          <PanelRight size={14} />
          Panel Der.
        </button>

        {canInstall && (
          <button
            type="button"
            className="topbar-btn install-btn"
            onClick={triggerInstall}
            title="Descargar e instalar Gato MapMaker como aplicación"
          >
            <Smartphone size={14} />
            Instalar App
          </button>
        )}

        <button
          className="topbar-btn"
          onClick={onOpenSettingsDialog}
          title="Ajustes del editor"
        >
          <Settings size={14} />
          Ajustes
        </button>

        <button className="topbar-btn primary" onClick={onOpenExportDialog}>
          <Download size={14} />
          Exportar
        </button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".json,.ddraft.json"
        style={{ display: 'none' }}
        onChange={handleOpenFile}
      />

      {showIosGuide && (
        <div className="modal-backdrop" onClick={() => setShowIosGuide(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span>Instalar Gato MapMaker en iOS</span>
              <button type="button" onClick={() => setShowIosGuide(false)} aria-label="Cerrar">
                <X size={16} />
              </button>
            </div>
            <div className="modal-body" style={{ fontSize: 13, lineHeight: 1.5 }}>
              <p style={{ color: 'var(--text-secondary)' }}>
                Puedes instalar <b>Gato MapMaker</b> en tu iPhone o iPad para usarlo a pantalla completa y sin conexión:
              </p>
              <div className="toggle-btn" style={{ justifyContent: 'flex-start', gap: 10 }}>
                <Share size={16} style={{ color: 'var(--accent)', flexShrink: 0 }} />
                <span>1. Toca el botón <b>Compartir</b> en la barra de Safari.</span>
              </div>
              <div className="toggle-btn" style={{ justifyContent: 'flex-start', gap: 10 }}>
                <PlusSquare size={16} style={{ color: 'var(--accent)', flexShrink: 0 }} />
                <span>2. Selecciona <b>«Añadir a pantalla de inicio»</b> y pulsa <b>Añadir</b>.</span>
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn-primary" onClick={() => setShowIosGuide(false)}>
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
