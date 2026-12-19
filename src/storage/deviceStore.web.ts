import { createStore, del, get, keys, set } from 'idb-keyval'
import { createMemoryStore, type KeyValueStore } from './keyValueStore'

/**
 * IndexedDB, which survives closing an installed PWA (sessionStorage does not on iOS).
 * Falls back to memory where IndexedDB is unavailable.
 */
export function createDeviceStore(name: string): KeyValueStore {
  if (typeof indexedDB === 'undefined') return createMemoryStore()
  const store = createStore(`solasta-installer-${name}`, 'kv')
  return {
    get: async (key) => (await get<string>(key, store)) ?? null,
    set: (key, value) => set(key, value, store),
    remove: (key) => del(key, store),
    keys: async () => (await keys(store)).map(String),
  }
}
