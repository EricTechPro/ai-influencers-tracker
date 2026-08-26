import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import OpportunitiesPage from "./page"

describe("opportunities route", () => {
  it("renders the synthesized what-to-make-next table", () => {
    const html = renderToStaticMarkup(OpportunitiesPage())

    expect(html).toContain("WHAT TO MAKE NEXT")
    expect(html).toContain("synthesized topics")
    expect(html).toContain("all verdicts")
  })
})
