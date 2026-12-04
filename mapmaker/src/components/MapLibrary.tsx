import React, { useEffect, useRef, useState } from 'react';
import { Download, FilePlus, FolderOpen, Map as MapIcon, Pencil, Trash2, X } from 'lucide-react';
import { saveProjectJson } from '../engine/exporter';
import { deleteMap, getMap, listMaps, type MapSummary } from '../store/mapLibrary';
import { markOpenedMapSaved, saveCurrentMapNow, useMapStore } from '../store/useMapStore';
import { useUiPrefs } from '../store/useUiPrefs';
import type { MapDocument } from '../types/map';

function ago(t: number) {
  const s = Math.round((Date.now() - t) / 1000);
  if (s < 60) return 'hace un momento';
  if (s < 3600) return `hace ${Math.round(s / 60)} min`;
  if (s < 86400) return `hace ${Math.round(s / 3600)} h`;
  return new Date(t).toLocaleDateString();
}

// The map menu: shown when the page opens and from the top bar. Open, download or delete
// any saved map, or start a new one.
export function MapLibraryDialog({ onClose, onNew }: { onClose: () => void; onNew: () => void }) {
  const [maps, setMaps] = useState<MapSummary[] | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const mapId = useMapStore((s) => s.mapId);
  const loadDocument = useMapStore((s) => s.loadDocument);
  const loadPreset = useMapStore((s) => s.loadPreset);
  const cyber = useUiPrefs((s) => s.appVariant) === 'cybergato';
  const fileRef = useRef<HTMLInputElement>(null);

  const refresh = () => listMaps().then(setMaps).catch(() => setMaps([]));

  useEffect(() => {
    // Show the list at once; then save the open map (once it is drawn) so its entry and
    // picture are current.
    refresh();
    const t = window.setTimeout(() => saveCurrentMapNow().finally(refresh), 900);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const open = async (id: string) => {
    if (id === mapId) return onClose();
    setBusy(id);
    await saveCurrentMapNow();
    const doc = await getMap(id).catch(() => undefined);
    setBusy(null);
    if (!doc) return alert('No se pudo abrir este mapa.');
    loadDocument(doc, id);
    markOpenedMapSaved();
    onClose();
  };

  const download = async (id: string) => {
    const doc = id === mapId ? useMapStore.getState().doc : await getMap(id).catch(() => undefined);
    if (doc) saveProjectJson(doc);
  };

  const remove = async (id: string) => {
    setConfirmId(null);
    await deleteMap(id).catch(() => undefined);
    if (id === mapId) {
      // The open map is gone: continue with the most recent other one, or a blank map.
      const next = maps?.find((m) => m.id !== id);
      const doc = next ? await getMap(next.id).catch(() => undefined) : undefined;
      if (next && doc) {
        loadDocument(doc, next.id);
        markOpenedMapSaved();
      }
      else loadPreset('blank');
    }
    refresh();
  };

  const importFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    file.text().then((text) => {
      try {
        const parsed = JSON.parse(text) as MapDocument;
        if (!parsed || !Array.isArray(parsed.levels) || !(parsed.width > 0)) throw new Error('bad');
        saveCurrentMapNow().finally(() => {
          loadDocument(parsed);
          onClose();
        });
      } catch {
        alert('No se pudo leer el archivo .ddraft.json');
      }
    });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card library-card" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Mis mapas">
        <div className="modal-header">
          <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <MapIcon size={16} /> {cyber ? 'CyberGato' : 'Gato'} MapMaker · Mis mapas
          </span>
          <button type="button" onClick={onClose} aria-label="Cerrar">
            <X size={16} />
          </button>
        </div>

        <div className="library-actions">
          <button className="btn-primary" onClick={onNew}>
            <FilePlus size={14} /> Nuevo mapa
          </button>
          <button className="btn-secondary" onClick={() => fileRef.current?.click()}>
            <FolderOpen size={14} /> Abrir archivo
          </button>
          <button className="btn-secondary" onClick={() => saveCurrentMapNow().finally(() => { loadPreset('sanctuary'); onClose(); })}>
            Plantilla: Santuario
          </button>
          <button className="btn-secondary" onClick={() => saveCurrentMapNow().finally(() => { loadPreset('quarter'); onClose(); })}>
            Plantilla: Barrio
          </button>
          <input ref={fileRef} type="file" accept=".json,.ddraft.json,application/json" hidden onChange={importFile} />
        </div>

        <div className="library-body">
          {maps === null && <p className="library-empty">Cargando mapas…</p>}
          {maps?.length === 0 && <p className="library-empty">Todavía no hay mapas guardados. Crea uno nuevo para empezar.</p>}
          <div className="library-grid">
            {maps?.map((m) => (
              <div key={m.id} className={`library-item ${m.id === mapId ? 'current' : ''}`}>
                <button className="library-thumb" onClick={() => open(m.id)} title="Editar este mapa">
                  {m.thumb ? <img src={m.thumb} alt="" loading="lazy" /> : <MapIcon size={28} />}
                  {m.id === mapId && <span className="library-badge">Abierto</span>}
                </button>
                <div className="library-info">
                  <b title={m.name}>{m.name}</b>
                  <span>
                    {m.width}×{m.height} casillas · {ago(m.updatedAt)}
                  </span>
                </div>
                {confirmId === m.id ? (
                  <div className="library-buttons confirm">
                    <span style={{ fontSize: 11 }}>¿Borrar para siempre?</span>
                    <button className="btn-danger" onClick={() => remove(m.id)}>Sí, borrar</button>
                    <button className="btn-secondary" onClick={() => setConfirmId(null)}>No</button>
                  </div>
                ) : (
                  <div className="library-buttons">
                    <button className="btn-primary" onClick={() => open(m.id)} disabled={busy === m.id}>
                      <Pencil size={13} /> {m.id === mapId ? 'Seguir' : 'Editar'}
                    </button>
                    <button className="btn-secondary icon" onClick={() => download(m.id)} title="Descargar (.ddraft.json)" aria-label={`Descargar ${m.name}`}>
                      <Download size={14} />
                    </button>
                    <button className="btn-secondary icon danger" onClick={() => setConfirmId(m.id)} title="Borrar" aria-label={`Borrar ${m.name}`}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
