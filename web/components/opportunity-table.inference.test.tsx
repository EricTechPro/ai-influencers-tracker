// @vitest-environment jsdom

import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import type { OpportunityRow } from "@/lib/types"
import type { OppRowModel } from "@/lib/opportunity"
import { OpportunityTable } from "./opportunity-table"

const row: OpportunityRow = {
  topic_id: "claude-code-subagents",
  label: "Subagents and agent teams",
  video_ids: ["v1"],
  keyword: null,
  verdict: "MAKE_THIS_NOW",
  shape: "tutorial",
  hunch: false,
  score: { value: 71.9, out_of: 100, components: [] },
  demand: { band: "HIGH", fired: [], repo_velocity: 120, keyword_volume: 6000 },
  supply: { band: "OPEN", fired: [], videos: 1, creators: 1, window_days: 90 },
  evidence: [],
  own_coverage: { covered: false, suppressed: false, video_id: null, published_at: null },
  trust: {},
}

describe("OpportunityTable synthesis evidence", () => {
  it("shows the model reason after the user expands a synthesized topic", () => {
    const model: OppRowModel = {
      row,
      label: row.label,
      newest_video_at: "2026-08-23T00:00:00Z",
      creators: [],
      classifications: [{
        video_id: "v1",
        title: "Claude Code agent teams explained",
        reason: "Explains Claude Code agent teams",
      }],
    }

    render(<OpportunityTable models={[model]} />)
    fireEvent.click(screen.getByText(row.label).closest("tr")!)

    expect(screen.getByText(/Explains Claude Code agent teams/)).toBeTruthy()
    expect(screen.getByText("inference")).toBeTruthy()
  })
})
