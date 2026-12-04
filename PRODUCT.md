# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

(Se distribuye también como app de escritorio con Tauri, que envuelve la misma web; el lenguaje de diseño es web.)

## Users

Másters de rol (D&D 5e y similares) que preparan campañas y mundos propios. Trabajan entre sesiones, apuntando PNJ, lugares, facciones y sucesos, y durante la partida consultan rápido "¿quién era este?" o "¿qué hay en esta ciudad?".

## Product Purpose

Una wiki privada del mundo de la campaña: entradas enlazadas entre sí (personajes, lugares, objetos, grupos, eventos, lore) para que el máster tenga todo ordenado y lo encuentre al momento. Éxito = el máster abre VVG en vez de su libreta o un Notion desordenado, y localiza cualquier dato en segundos durante la partida.

## Positioning

Gratis y abierto: sin planes de pago, sin límites de documentos ni de mundos, y código abierto. Frente a vvd o World Anvil, que limitan el plan gratuito.

## Operating Context

- Preparación entre sesiones: escribir entradas largas, enlazar con `@`, organizar en carpetas.
- Durante la partida: búsqueda rápida (Ctrl+K), saltar entre entradas enlazadas, leer la ficha lateral.
- Uso en portátil o sobremesa, a menudo en una mesa con poca luz y otras cosas abiertas (dados, hojas, VTT).

## Capabilities and Constraints

- Mundos (crear, borrar, exportar e importar JSON).
- Entradas por tipo: personaje, lugar, objeto, grupo, evento, lore, mapa, sesión. Editor de texto rico (TipTap), enlaces `@` con referencias inversas ("Mencionado en"), ficha lateral con imagen y campos, etiquetas.
- Carpetas anidadas con arrastrar y soltar; portada del mundo por secciones; Explorar con filtros; búsqueda Ctrl+K.
- Datos solo en local (IndexedDB), sin cuentas ni servidor.
- Stack: Vite + React + TypeScript + Tailwind 4 + Dexie, empaquetado con Tauri 2.
- Mapas (Gato MapMaker) con chinchetas, línea temporal con calendario propio, relaciones tipadas, grafo, árbol genealógico, plantillas, bloque de estadísticas 5e, diario de sesiones, secretos del máster, exportación para jugadores y sincronización mediante archivo vinculado.
- Sin servidor: compartir es un HTML exportado; sincronizar, un archivo en una carpeta en la nube del usuario.

## Brand Commitments

Nombre: VVG. El usuario ha dado libertad total sobre el aspecto: el logo, el color morado y el tema oscuro actuales no son vinculantes.

## Evidence on Hand

Ninguna: no hay testimonios, usuarios, capturas reales ni métricas. No inventarlos.

## Product Principles

1. Encontrar antes que decorar: cualquier dato a dos pulsaciones durante la partida.
2. Escribir sin fricción: el editor y los enlaces `@` son el centro.
3. Sin muros de pago: nada se esconde tras un plan.
4. Tus datos son tuyos: local, exportable, abierto.
