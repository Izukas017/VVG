import { useRef } from 'react';
import {
  renderMapScene,
  type RenderOptions,
} from '../engine/renderer';
import { getPlaceholderServes, onTexturesChanged } from '../engine/textures';
import type { MapDocument } from '../types/map';
import { useEffect } from 'react';

const SHARPEN_DELAY = 140; // ms without zooming before the map is redrawn sharp

// How the editor draws the map; lower settings trade sharpness and effects for speed.
export interface SceneQuality {
  layerLimit: number; // px cap for terrain / water bitmaps
  frameBudget: number; // device px the cached map bitmap may hold (whole map when it fits)
  margin: number; // css px drawn around the screen when the whole map does not fit
  live?: boolean; // the map is changing under the pointer (painting, dragging): draw only the screen
}

export interface SceneView {
  width: number;
  height: number;
  dpr: number;
  ppg: number;
  panX: number;
  panY: number;
}

interface Frame extends SceneView {
  doc: MapDocument;
  contentKey: string;
  // Part of the map held by the bitmap, in css px of the map at frame.ppg.
  rx: number;
  ry: number;
  rw: number;
  rh: number;
  incomplete: boolean; // drawn with stand-ins for textures still being painted
}

/**
 * Keeps the last rendered map as a bitmap: the whole map when it fits in the budget, else the
 * screen plus a margin. Hovering and panning only copy it; zooming stretches it and redraws once
 * the wheel rests; the map itself is redrawn when it changes.
 */
export function useSceneFrame(redraw: () => void) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const frameRef = useRef<Frame | null>(null);
  const sharpenRef = useRef<{ ppg: number; timer: number; due: boolean } | null>(null);

  // Textures arrive from the background painters: redraw only if the last frame lacked some.
  useEffect(
    () =>
      onTexturesChanged(() => {
        if (frameRef.current?.incomplete) {
          frameRef.current = null;
          redraw();
        }
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  return (
    target: CanvasRenderingContext2D,
    doc: MapDocument,
    view: SceneView,
    contentKey: string,
    options: Omit<RenderOptions, 'ppg'>,
    quality: SceneQuality,
  ) => {
    const { width, height, dpr, ppg, panX, panY } = view;
    const canvas = (canvasRef.current ??= document.createElement('canvas'));
    let frame = frameRef.current;

    const changed =
      !frame ||
      frame.doc !== doc ||
      frame.contentKey !== contentKey ||
      frame.width !== width ||
      frame.height !== height ||
      frame.dpr !== dpr;

    const mapW = doc.width * ppg;
    const mapH = doc.height * ppg;
    // Where the cached bitmap lands on screen under the current pan and zoom.
    const place = (f: Frame) => {
      const k = ppg / f.ppg;
      return { x: panX + f.rx * k, y: panY + f.ry * k, w: f.rw * k, h: f.rh * k };
    };
    // The part of the screen the map covers (nothing else needs the bitmap).
    const need = {
      x0: Math.max(0, panX),
      y0: Math.max(0, panY),
      x1: Math.min(width, panX + mapW),
      y1: Math.min(height, panY + mapH),
    };
    if (need.x1 <= need.x0 || need.y1 <= need.y0) return; // map off screen

    let render = changed;
    if (frame && !changed) {
      const at = place(frame);
      const covered =
        at.x <= need.x0 + 0.5 && at.y <= need.y0 + 0.5 && at.x + at.w >= need.x1 - 0.5 && at.y + at.h >= need.y1 - 0.5;
      if (frame.ppg === ppg) {
        if (!covered) render = true;
      } else if (!covered || sharpenRef.current?.due) {
        render = true;
      } else if (sharpenRef.current?.ppg !== ppg) {
        window.clearTimeout(sharpenRef.current?.timer);
        const pending = { ppg, timer: 0, due: false };
        pending.timer = window.setTimeout(() => {
          pending.due = true;
          redraw();
        }, SHARPEN_DELAY);
        sharpenRef.current = pending;
      }
    }

    if (render) {
      window.clearTimeout(sharpenRef.current?.timer);
      sharpenRef.current = null;
      // Whole map if it fits in the budget, else what is on screen plus a margin.
      let rx = 0;
      let ry = 0;
      let rw = mapW;
      let rh = mapH;
      if (quality.live || mapW * mapH * dpr * dpr > quality.frameBudget) {
        const m = quality.live ? 0 : quality.margin;
        rx = Math.max(0, need.x0 - panX - m);
        ry = Math.max(0, need.y0 - panY - m);
        rw = Math.min(mapW, need.x1 - panX + m) - rx;
        rh = Math.min(mapH, need.y1 - panY + m) - ry;
      }
      const w = Math.max(1, Math.ceil(rw * dpr));
      const h = Math.max(1, Math.ceil(rh * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const ctx = canvas.getContext('2d')!;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.setTransform(dpr, 0, 0, dpr, -rx * dpr, -ry * dpr);
      const serves = getPlaceholderServes();
      renderMapScene(ctx, doc, {
        ...options,
        ppg,
        overlay: false,
        maxLayerSize: quality.layerLimit,
      });
      frame = { ...view, doc, contentKey, rx, ry, rw: w / dpr, rh: h / dpr, incomplete: getPlaceholderServes() !== serves };
      frameRef.current = frame;
    }

    const at = place(frame!);
    target.drawImage(canvas, at.x, at.y, at.w, at.h);
  };
}
