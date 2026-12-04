---
version: 1
slug: "src-app-tsx"
primary_target: "src/App.tsx"
related_targets: []
---

# Surface: VVG app shell (all screens)

Scope: the whole working app (world list, world home, explore, entry). Mode: Operate.
Audience/job: tabletop GMs preparing campaigns and looking things up mid-session. Task first: find, read, write, link.
Constraints: keep every function and route; standard web controls; works offline in Tauri (fonts bundled).

## Direction contract

THESIS: VVG is the campaign's reference manual lying open at a tabbed section. It refuses the category default of a grey dark-mode sidebar with one purple accent; colour does structural work as section boards.

OWN-WORLD: milk-acetate leaves (#f4efe4) laid over full-strength section boards, one hue per entry type: character oxide orange, place grass, thing chrome yellow, group ultramarine, event violet, lore teal, world/all sienna; vermilion held out for errors and destructive actions only. Print-ink black (#151310) rules and type. Archivo (condensed bold, uppercase) for heads and controls, EB Garamond 17/26 at 62ch for prose, Martian Mono for labels, call numbers and counts (tabular). Leaves carry one short hard shadow on the cut side; corners square; buttons chrome-yellow with ink border, secondary ink-outline turning solid black when active.

STORY: the GM sees their world's sections and extent at a glance, opens any entry in two moves (tab or Ctrl+K), writes with @-links, and reads backlinks as the manual's cross-references.

FIRST VIEWPORT: left index rail (world, search, home, explore, folder tree). Centre: the current leaf on its section board; entry title in Archivo condensed, call number (e.g. PJ·014) in mono top-left, prose column 62ch, infobox leaf at right. Right fore edge: the stepped tab rail, one tab per type, height proportional to entry count, current tab extended and continuous with the board. Primary action (new entry) chrome-yellow in the index rail head.

FORM: challenger rw-manual-acetate-tab-board, chosen by the user over assigned candidate 5 (library card catalog); seed:9b3940b9b228cd6f. Raises: Ikeda datamatics (tabular mono numerics everywhere a count appears); character goods catalog (every entry card carries one fixed summary line under its name); timetable slide rack (rank by weight and case, few sizes); gate board (entries changed this session keep a filled hole mark). Signature move: the extent tab rail. Motion: no easing, 90ms steps(2) hinge on leaves and tabs; reduced motion disables it.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
