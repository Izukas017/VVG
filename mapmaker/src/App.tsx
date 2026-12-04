import React, { useEffect, useState } from 'react';
import { ExportDialog, NewMapDialog, SettingsDialog } from './components/Dialogs';
import { MapLibraryDialog } from './components/MapLibrary';
import { MapCanvas } from './components/MapCanvas';
import { RightPanel } from './components/RightPanel';
import { StatusBar } from './components/StatusBar';
import { ToolDrawer } from './components/ToolDrawer';
import { ToolRail } from './components/ToolRail';
import { TopBar } from './components/TopBar';
import { usePerf, useUiPrefs } from './store/useUiPrefs';
import { getMap } from './store/mapLibrary';
import { markOpenedMapSaved, saveCurrentMapNow, useMapStore } from './store/useMapStore';

// Enlace desde VVG: ?map=<id> abre ese mapa, ?new=1 empieza uno nuevo y
// ?return=<ruta de VVG> muestra el botón de volver. Solo se aceptan rutas
// relativas de VVG para que el enlace no pueda llevar a otra web.
const params = new URLSearchParams(window.location.search);
const linkedMapId = params.get('map');
const startNew = params.has('new');
const rawReturn = params.get('return');
const returnTo = rawReturn && /^\.\/(index\.html)?#\//.test(rawReturn) ? rawReturn : null;

export function App() {
  const [showNew, setShowNew] = useState(startNew);
  const [showExport, setShowExport] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  // The map menu greets the user when the page opens.
  const [showLibrary, setShowLibrary] = useState(!linkedMapId && !startNew);

  useEffect(() => {
    if (!linkedMapId) return;
    (async () => {
      await saveCurrentMapNow();
      const doc = await getMap(linkedMapId).catch(() => undefined);
      if (!doc) {
        alert('Ese mapa ya no está en tu biblioteca. Elige otro.');
        setShowLibrary(true);
        return;
      }
      useMapStore.getState().loadDocument(doc, linkedMapId);
      markOpenedMapSaved();
    })();
  }, []);
  const appVariant = useUiPrefs((s) => s.appVariant);
  const perf = usePerf();

  useEffect(() => {
    document.title =
      appVariant === 'cybergato'
        ? 'CyberGato MapMaker v0.8.2 — Editor de Mapas Tácticos'
        : 'Gato MapMaker v0.8.2 — Editor de Mapas Tácticos';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', appVariant === 'cybergato' ? '#120c24' : '#1d2027');
    }
  }, [appVariant]);

  return (
    <div className="app-shell" data-variant={appVariant} data-lite={perf.uiEffects ? undefined : ''}>
      <TopBar
        onOpenNewDialog={() => setShowNew(true)}
        onOpenExportDialog={() => setShowExport(true)}
        onOpenSettingsDialog={() => setShowSettings(true)}
        onOpenLibrary={() => setShowLibrary(true)}
        returnTo={returnTo}
      />
      <main className="app-workspace">
        <ToolRail />
        <ToolDrawer />
        <MapCanvas />
        <RightPanel />
      </main>
      <StatusBar />

      {showNew && <NewMapDialog onClose={() => setShowNew(false)} />}
      {showExport && <ExportDialog onClose={() => setShowExport(false)} />}
      {showSettings && <SettingsDialog onClose={() => setShowSettings(false)} />}
      {showLibrary && (
        <MapLibraryDialog
          onClose={() => setShowLibrary(false)}
          onNew={() => {
            setShowLibrary(false);
            setShowNew(true);
          }}
        />
      )}
    </div>
  );
}
export default App;
