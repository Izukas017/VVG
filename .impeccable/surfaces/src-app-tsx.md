---
version: 1
slug: "src-app-tsx"
primary_target: "src/App.tsx"
related_targets: []
---

# Surface: VVG app shell (all screens)

Scope: the whole working app (world list, world home, explore, entry). Mode: Operate.
Audience/job: tabletop GMs preparing campaigns and looking things up mid-session. Task first: find, read, write, link.
Constraints: keep every function and route; standard web controls; works offline in Tauri (fonts bundled). User rejected the tabbed-manual build: too many colours, the side tab rail, and condensed caps plus serif body.

## Direction contract

THESIS: VVG is the GM's own campaign book: dark, gilded, led by cover art. It refuses both the grey SaaS wiki and the multi-colour section boards the user rejected; one gold carries every emphasis.

OWN-WORLD: warm near-black ground (#0f0d0b) with raised panels (#18150f, #211c15) and hairline bronze borders (#2f2920); parchment text (#ece4d4), muted (#a99d87). Gold (#d6b16a) is the only hue: primary action, links, active state, rules and ornament. Entry types are told apart by drawn icons, never by colour. Alegreya (calligraphic book serif, title case) for display and headings; Alegreya Sans for UI and body. Cover images run full-bleed and fade into the ground.

STORY: the GM opens a world and sees its cover and contents, jumps to any entry in two moves (sidebar or Ctrl+K), writes with @-links, and follows cross-references.

FIRST VIEWPORT: left sidebar (world, gold New entry button, search, index, explore, folder tree). Main: on world home, a full-width cover banner with the world title in Alegreya over a gradient fade, then contents by type and recent entries; on an entry, the entry image as a banner behind the title, prose at 68ch, a framed stat panel at right.

FORM: pinned by the user ("Fantasía épica: oscuro con dorados, imágenes grandes de portada y una tipografía con carácter"); seed: none (pinned). Signature move: gilded cover banners that fade into the page, with a thin gold double rule as the section ornament.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
