import * as SecureStore from 'expo-secure-store'
import type { KeyValueStore } from './keyValueStore'

/**
 * Native: the Keychain (iOS) or Keystore (Android) through expo-secure-store. SecureStore has no way
 * to list keys, so this keeps its own index. Values over about 2 KB trigger a warning on some
 * devices; if the offline queue grows past that on native, move it to expo-sqlite.
 */
export function createDeviceStore(name: string): KeyValueStore {
  const prefix = `solasta-installer.${name}.`
  const indexKey = `${prefix}__keys`
  const safe = (key: string) => prefix + key.replace(/[^A-Za-z0-9._-]/g, '_')

  async function readIndex(): Promise<string[]> {
    const raw = await SecureStore.getItemAsync(indexKey)
    return raw ? (JSON.parse(raw) as string[]) : []
  }

  return {
    get: (key) => SecureStore.getItemAsync(safe(key)),
    async set(key, value) {
      await SecureStore.setItemAsync(safe(key), value)
      const index = await readIndex()
      if (!index.includes(key)) await SecureStore.setItemAsync(indexKey, JSON.stringify([...index, key]))
    },
    async remove(key) {
      await SecureStore.deleteItemAsync(safe(key))
      const index = await readIndex()
      if (index.includes(key)) await SecureStore.setItemAsync(indexKey, JSON.stringify(index.filter((k) => k !== key)))
    },
    keys: readIndex,
  }
}
