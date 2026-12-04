import { useEffect, useRef, useState } from 'react';
import { getPropThumbnail, peekPropThumbnail } from '../engine/props';
import type { CustomAsset } from '../types/map';

const BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';

// Thumbnails are drawn only when their card scrolls into view, a few per frame, so opening a
// category with hundreds of models never freezes the page.
const queue: (() => void)[] = [];
let pumping = false;
function pump() {
  const start = performance.now();
  while (queue.length && performance.now() - start < 8) queue.shift()!();
  if (queue.length) requestAnimationFrame(pump);
  else pumping = false;
}
function schedule(job: () => void) {
  queue.push(job);
  if (!pumping) {
    pumping = true;
    requestAnimationFrame(pump);
  }
}

export function PropThumb({ id, alt, customAssets }: { id: string; alt: string; customAssets?: CustomAsset[] }) {
  const ref = useRef<HTMLImageElement>(null);
  const [src, setSrc] = useState(() => peekPropThumbnail(id, customAssets));

  useEffect(() => {
    if (src) return;
    const el = ref.current;
    if (!el) return;
    let live = true;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        schedule(() => live && setSrc(getPropThumbnail(id, customAssets)));
      },
      { rootMargin: '240px' }
    );
    io.observe(el);
    return () => {
      live = false;
      io.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, src]);

  return <img ref={ref} src={src || BLANK} alt={alt} decoding="async" />;
}
