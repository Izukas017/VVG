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

## Novedades (v0.2)

- **Línea temporal** con **calendario propio** del mundo (meses y era): pon fecha (y fecha final) a cualquier entrada.
- **Relaciones** tipadas entre entradas (familia, aliados, enemigos, miembro de, vive en, posee…), visibles desde las dos puntas.
- **Grafo** interactivo de menciones `@` y relaciones, con filtro por tipo y vista centrada en una entrada.
- **Árbol genealógico** generado a partir de las relaciones de familia.
- **Plantillas**: PNJ, criatura 5e, ciudad, mazmorra, facción, deidad, objeto mágico, sesión, suceso… y las tuyas («Plantilla» en la cabecera de una entrada).
- **Bloque de estadísticas 5e** editable en personajes y grupos.
- **Diario de sesiones**: tipo «Sesión» con numeración y quién apareció.
- **Secretos del máster**: entradas secretas y bloques «Solo para el máster» dentro del texto.
- **Exportar para jugadores**: un único HTML de solo lectura sin secretos.
- **Editor más completo**: imágenes dentro del texto, tablas, enlaces web, subrayado, resaltado y centrado.
- **Papelera** (restaurar entradas borradas, con sus relaciones) e **historial de versiones** de cada entrada.
- **Tableros**: pizarras libres con tarjetas de entradas, notas y flechas.
- **Mesa**: tirador de dados (`2d6+3`, `4d6kh3`, ventaja/desventaja), control de combate con iniciativa, PG y CA (trae los datos de las criaturas con estadísticas) y generador de nombres.
- **Favoritas** fijadas en la barra lateral.
- **Exportar a Markdown** (.zip con un archivo por entrada y `[[enlaces]]`, listo para Obsidian).
- **Sincronizar entre equipos**: vincula un mundo a un archivo en Dropbox/Drive/OneDrive y se guarda solo (Chrome, Edge y app de Windows). Importar un mundo que ya existe ofrece actualizarlo en vez de duplicarlo.

## En el móvil

- **Android**: descarga el `.apk` de la última [Release](https://github.com/Izukas017/VVG/releases) e instálalo (pide permitir apps de origen desconocido). O abre la web en Chrome y pulsa «Instalar app».
- **iPhone / iPad**: abre https://izukas017.github.io/VVG/ en Safari → Compartir → «Añadir a pantalla de inicio». Funciona sin conexión.
- En pantallas pequeñas hay barra de navegación inferior, el grafo y los tableros se mueven con el dedo y se acercan pellizcando.
- Los datos se guardan en cada dispositivo. Para pasar un mundo del ordenador al móvil, usa Exportar/Importar.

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
