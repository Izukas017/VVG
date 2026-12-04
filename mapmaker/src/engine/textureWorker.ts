/// <reference lib="webworker" />
// Builds procedural textures away from the page, so a slow computer keeps scrolling smoothly
// while they are made. Finished textures are kept in the browser's Cache Storage: the next
// visit loads them instead of painting them again.
import { paintTexture, TEXTURE_SIZE, type TextureKind } from './textureGen';

declare const self: DedicatedWorkerGlobalScope;

// The worker's own file name carries a hash of its code in a build, so textures painted by an
// older version are never reused.
const VERSION = new URL(self.location.href).pathname.split('/').pop() ?? 'dev';
const CACHE = 'gato-textures';
const persistent = typeof caches !== 'undefined' && !VERSION.endsWith('.ts');
let cleaned = false;

async function cached(key: string): Promise<ImageBitmap | null> {
  if (!persistent) return null;
  try {
    const cache = await caches.open(CACHE);
    if (!cleaned) {
      cleaned = true;
      // Drop textures of older versions.
      for (const req of await cache.keys()) {
        if (!req.url.includes(`/${VERSION}/`)) void cache.delete(req);
      }
    }
    const hit = await cache.match(key);
    return hit ? await createImageBitmap(await hit.blob()) : null;
  } catch {
    return null;
  }
}

self.onmessage = async (e: MessageEvent<{ kind: TextureKind; id: string }>) => {
  const { kind, id } = e.data;
  const key = `https://textures.local/${VERSION}/${kind}/${id}`;
  let bitmap = await cached(key);
  if (!bitmap) {
    const canvas = new OffscreenCanvas(TEXTURE_SIZE, TEXTURE_SIZE);
    const ctx = canvas.getContext('2d')!;
    paintTexture(ctx as unknown as CanvasRenderingContext2D, kind, id);
    if (persistent) {
      try {
        const blob = await canvas.convertToBlob({ type: 'image/png' });
        void caches.open(CACHE).then((c) => c.put(key, new Response(blob)));
      } catch {
        // storage full or blocked: keep going without it
      }
    }
    bitmap = canvas.transferToImageBitmap();
  }
  self.postMessage({ kind, id, bitmap }, [bitmap]);
};
