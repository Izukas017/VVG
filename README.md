# VVG

Herramienta de worldbuilding: mundos, wiki y entradas enlazadas. Web + app de escritorio (Tauri).

## Qué hay (v0.1)

- **Mundos**: crea, borra, exporta e importa (JSON) mundos completos.
- **Entradas**: personajes, lugares, objetos, grupos, eventos y lore.
  - Editor de texto rico (títulos, listas, citas…).
  - Enlaces entre entradas escribiendo `@` → autocompletado.
  - **Mencionado en**: referencias inversas automáticas.
  - Ficha lateral (infobox) con imagen y campos editables, con plantilla por tipo.
  - Etiquetas.
- **Carpetas** anidadas con arrastrar y soltar.
- **Portada de la wiki** por secciones, **Explorar** con filtros por tipo/etiqueta, **búsqueda rápida** con `Ctrl+K`.
- Todo se guarda en local (IndexedDB), sin servidor.
- **Mapas con Gato MapMaker** (ver abajo).

## Gato MapMaker

VVG incluye [Gato MapMaker](https://github.com/Izukas017/gato-mapmaker) en `mapmaker/` (se abre en `mapmaker.html`).

- Entradas de tipo **Mapa**: eliges un mapa de tu biblioteca de Gato MapMaker, VVG lo dibuja con su mismo motor (con luces) y puedes poner **chinchetas** que enlazan a otras entradas. Las entradas con chincheta muestran el mapa en "Mencionado en".
- **Editar en Gato MapMaker** abre ese mapa en el editor, y el botón **← VVG** guarda y vuelve a la entrada.
- Los dos comparten la biblioteca de mapas del navegador (IndexedDB `gato_mapmaker_library`). En GitHub Pages, `izukas017.github.io/VVG` y `izukas017.github.io/gato-mapmaker` son el mismo origen, así que los mapas hechos en la web de Gato MapMaker también aparecen en VVG, y al revés.
- Exportar un mundo de VVG no incluye los mapas: se guardan y exportan desde Gato MapMaker (`.ddraft.json`).
- Para traer la última versión de Gato MapMaker: `scripts/sync-mapmaker.sh [rama]`. Copia su `src/`, vuelve a aplicar los cambios de VVG (`mapmaker/vvg.patch`) y apunta el commit en `mapmaker/UPSTREAM`.

## Desarrollo

```bash
npm install
npm run dev          # web en http://localhost:1420
npm run tauri dev    # app de escritorio
npm run tauri build  # instalador para tu sistema
```

Los instaladores de Windows/Mac/Linux los genera la GitHub Action **Build desktop app** (lanzándola a mano o con un tag `v*`).

## Stack

Vite + React 19 + TypeScript · Tailwind 4 · TipTap · Dexie (IndexedDB) · Tauri 2
