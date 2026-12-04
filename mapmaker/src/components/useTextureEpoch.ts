import { useSyncExternalStore } from 'react';
import { getTextureEpoch, onTexturesChanged } from '../engine/textures';

// Re-renders the component when background-painted textures arrive (for texture previews).
export function useTextureEpoch(): number {
  return useSyncExternalStore(onTexturesChanged, getTextureEpoch);
}
