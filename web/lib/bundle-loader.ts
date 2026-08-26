import { readFileSync, statSync } from "node:fs"
import path from "node:path"

interface CacheEntry {
  stamp: string
  value: unknown
}

/**
 * Parse each bundle once per file version, then notice when build_data rewrites it.
 *
 * The dev server survives refresh runs. A process-lifetime cache made every successful rebuild
 * invisible until the server restarted, so the app could truthfully say "swept today" while
 * rendering yesterday's opportunities. mtime + size is the file's public refresh boundary.
 */
export function createBundleLoader(dbDir: string) {
  const cache = new Map<string, CacheEntry>()

  return function load<T>(name: string): T {
    const file = path.join(dbDir, name)
    const stat = statSync(file, { bigint: true })
    const stamp = `${stat.mtimeNs}:${stat.size}`
    const hit = cache.get(name)
    if (hit?.stamp === stamp) return hit.value as T

    const value = JSON.parse(readFileSync(file, "utf8")) as T
    cache.set(name, { stamp, value })
    return value
  }
}
