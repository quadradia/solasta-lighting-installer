/** A small async string store. Web uses IndexedDB; native uses the Keychain / Keystore. */
export interface KeyValueStore {
  get(key: string): Promise<string | null>
  set(key: string, value: string): Promise<void>
  remove(key: string): Promise<void>
  /** Every key the store holds (oidc-client-ts lists its state entries this way). */
  keys(): Promise<string[]>
}

/** An in-memory store for tests and for browsers that block IndexedDB (private mode). */
export function createMemoryStore(initial: Record<string, string> = {}): KeyValueStore {
  const data = new Map(Object.entries(initial))
  return {
    get: async (key) => data.get(key) ?? null,
    set: async (key, value) => {
      data.set(key, value)
    },
    remove: async (key) => {
      data.delete(key)
    },
    keys: async () => [...data.keys()],
  }
}
