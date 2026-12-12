// Transient audio data. Only the visualizer subscribes to these updates.
export const bandCount = 32;
const silence = new Uint8Array(bandCount);
let current: Uint8Array = silence;
const listeners = new Set<() => void>();
export const spectrum = {
  snapshot: () => current,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  },
  publish(levels: Uint8Array | null) {
    current = levels ?? silence;
    listeners.forEach(listener => listener());
  },
};
