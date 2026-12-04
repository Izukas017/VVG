import type { LayerVisibility, MapLevel, Point, SelectionRef } from '../types/map';
import { polylineTouchesRect, samplePath } from './paths';

// The level as the user sees it: whatever sits on a hidden layer cannot be picked.
export function visibleContent(level: MapLevel, layers: LayerVisibility): MapLevel {
  return {
    ...level,
    objects: layers.objects
      ? level.objects.filter((o) => o.layer !== 'roof' || layers.roofs)
      : [],
    lights: layers.lighting ? level.lights : [],
    portals: layers.portals ? level.portals : [],
    rooms: level.rooms.filter((r) => layers.floors || (layers.walls && r.wallStyle)),
    walls: layers.walls ? level.walls : [],
    paths: layers.paths ? level.paths : [],
    roofs: layers.roofs ? level.roofs : [],
  };
}

// Point items count when their centre is in the box; shapes when the box touches their line.
export function boxSelect(level: MapLevel, min: Point, max: Point): SelectionRef[] {
  const out: SelectionRef[] = [];
  const centred = (kind: 'object' | 'light' | 'portal', items: (Point & { id: string })[]) => {
    for (const it of items) {
      if (it.x >= min.x && it.x <= max.x && it.y >= min.y && it.y <= max.y) {
        out.push({ kind, id: it.id });
      }
    }
  };
  centred('object', level.objects);
  centred('light', level.lights);
  centred('portal', level.portals);

  const touched = (
    kind: 'room' | 'wall' | 'path' | 'roof',
    id: string,
    points: Point[],
    closed: boolean
  ) => {
    if (polylineTouchesRect(points, closed, min, max)) out.push({ kind, id });
  };
  for (const w of level.walls) touched('wall', w.id, w.points, w.closed);
  for (const p of level.paths) touched('path', p.id, samplePath(p), false);
  for (const r of level.rooms) touched('room', r.id, r.points, true);
  for (const r of level.roofs) touched('roof', r.id, r.points, true);
  return out;
}

// What makes two items "the same": the model for objects (or its family: colours and
// variants), the style for walls, paths and roofs, the kind for doors, the colour for lights.
export function similarTo(
  level: MapLevel,
  ref: SelectionRef,
  match: 'exact' | 'family',
  family: (propId: string) => string
): (r: SelectionRef) => boolean {
  const byId = <T extends { id: string }>(items: T[]) => new Map(items.map((it) => [it.id, it]));
  const objects = byId(level.objects);
  const walls = byId(level.walls);
  const paths = byId(level.paths);
  const portals = byId(level.portals);
  const rooms = byId(level.rooms);
  const roofs = byId(level.roofs);
  const lights = byId(level.lights);
  const key = (r: SelectionRef): string | undefined => {
    switch (r.kind) {
      case 'object': {
        const id = objects.get(r.id)?.propId;
        if (!id) return undefined;
        return match === 'exact' ? id : family(id.split('__')[0]);
      }
      case 'wall':
        return walls.get(r.id)?.style;
      case 'path':
        return paths.get(r.id)?.style;
      case 'portal':
        return portals.get(r.id)?.kind;
      case 'roof':
        return roofs.get(r.id)?.style;
      case 'light':
        return lights.get(r.id)?.color;
      case 'room': {
        const room = rooms.get(r.id);
        return room && `${room.floor}|${room.wallStyle ?? ''}`;
      }
    }
  };
  const target = key(ref);
  return (r) => r.kind === ref.kind && target !== undefined && key(r) === target;
}
