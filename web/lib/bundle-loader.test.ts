import { mkdtempSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import { describe, expect, it } from "vitest"
import { createBundleLoader } from "./bundle-loader"

describe("bundle loader refresh visibility", () => {
  it("returns a rebuilt bundle without restarting the server", () => {
    const dir = mkdtempSync(path.join(tmpdir(), "ait-bundles-"))
    const file = path.join(dir, "meta.json")
    const load = createBundleLoader(dir)

    writeFileSync(file, JSON.stringify({ build: 1 }))
    expect(load<{ build: number }>("meta.json").build).toBe(1)

    writeFileSync(file, JSON.stringify({ build: 2, changed: true }))
    expect(load<{ build: number }>("meta.json").build).toBe(2)
  })
})
