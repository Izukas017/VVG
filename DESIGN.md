# Design

VVG es el libro de campaña del máster: oscuro, con dorados y encabezado por imágenes de portada. Un solo color, el oro, carga todo el énfasis; los tipos de entrada se distinguen por icono, nunca por color.

Dirección elegida por el usuario: «Fantasía épica: oscuro con dorados, imágenes grandes de portada y una tipografía con carácter». Rechazado expresamente: muchos colores de fondo, pestañas laterales de colores, títulos en mayúsculas condensadas y texto con serifa.

## Color

| Token | Valor | Uso |
|---|---|---|
| `night` | #0f0d0b | Fondo de página |
| `night-2` | #18150f | Paneles, barra lateral, cabeceras de tabla |
| `night-3` | #211c15 | Hover, elemento activo, huecos de imagen |
| `night-4` | #2c261d | Hover de botón |
| `bronze` | #2f2920 | Bordes y separadores |
| `bronze-2` | #4a4033 | Bordes de controles |
| `parch` | #ece4d4 | Texto principal y títulos |
| `parch-2` | #c9bea9 | Cuerpo del editor, texto secundario fuerte |
| `mute` | #a99d87 | Texto secundario |
| `dim` | #8c8170 | Metadatos, placeholders |
| `gold` | #d6b16a | Acción principal, activo, enlaces, ornamento |
| `gold-2` | #e8c987 | Hover del oro, títulos de sección en prosa |
| `gold-deep` | #8a6d35 | Borde de hover y marco de la ficha |
| `blood` | #e0675a | Solo errores y acciones destructivas |

Estrategia: contenida. Neutros cálidos casi negros más un único acento dorado. La imagen de portada aporta el color.

## Tipografía

- **Display**: Alegreya Variable (600), en minúsculas normales, `letter-spacing: -0.01em`. Títulos de mundo y entrada, encabezados de sección, nombres en tarjetas y ficha.
- **Texto e interfaz**: Alegreya Sans (400/500/700). Prosa del editor a 18px/1.7 y 68ch.
- Cifras: `lining-nums tabular-nums` en todo el cuerpo.
- Fuentes autoalojadas con @fontsource (funcionan sin conexión en Tauri).

## Componentes

- **Portada (`Cover`)**: imagen a todo el ancho que se funde con el fondo mediante un degradado inferior. Sin imagen, fondo radial oscuro; en el mundo lleva además la inicial en oro al 7 %. Botón para subir o quitar la portada al pasar el ratón.
- **Filete dorado (`gilt-rule`)**: doble línea de 4px (oro al 70 % y al 30 %). Es el ornamento de sección.
- **Botones**: `btn` (oscuro con borde bronce), `btn-gold` (principal, texto `night`), `btn-ghost`, `btn-danger`; `aria-pressed` usa un fondo de oro al 15 %. Radio de 6px.
- **Campos**: `field` con borde `bronze-2`, que pasa a oro con el foco.
- **Ficha de entrada**: marco doble (borde `gold-deep` y borde interior `bronze`), retrato 4:5, nombre en display oro y filas de campo y valor.
- **Menciones `@`**: texto `gold-2` subrayado en oro al 45 %.
- **Barra lateral**: `night-2`; las filas activas van en `night-3` con texto oro y los iconos de tipo en tinta al 70 %. Un punto dorado marca las entradas editadas en la sesión.

## Movimiento

Una única entrada de página: 380ms `cubic-bezier(0.16,1,0.3,1)`, que sube de 6px con la opacidad de 0.4 a 1. Las imágenes de tarjetas escalan al 103 % en hover. Todo se desactiva con `prefers-reduced-motion`.

## Superficies del navegador

Selección de texto en oro al 40 %, caret y foco en oro, scrollbars finas en `night-4` y `<option>` sobre `night-2`.
