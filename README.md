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
