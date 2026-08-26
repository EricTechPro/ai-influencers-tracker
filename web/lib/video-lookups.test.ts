import { describe, expect, it } from "vitest"
import { createVideoLookups } from "./bundles"
import type { VideosBundle } from "./types"

function bundle(title: string): VideosBundle {
  return {
    version: 4,
    generated_at: "2026-08-23T00:00:00Z",
    videos: [{
      video_id: "v1",
      channel_id: "c1",
      title,
      published_at: "2026-08-23T00:00:00Z",
      type: "long",
      view_count: 1,
      duration_s: 60,
      topic_assignments: [],
      topic_classification: null,
      tags: [],
      multiplier: { state: "ok", value: 1, baseline: 1, baseline_n: 1, source: "youtube" },
      comment_stats: null,
      traction: { still_growing: false, share_recent_7d: 0, views_gained: {} },
    }],
  }
}

describe("versioned video lookups", () => {
  it("rebuilds its indexes when the bundle loader returns a rebuilt object", () => {
    let current = bundle("before synthesis")
    const lookup = createVideoLookups(() => current)

    expect(lookup.byId(["v1"])[0].title).toBe("before synthesis")
    current = bundle("after synthesis")
    expect(lookup.byId(["v1"])[0].title).toBe("after synthesis")
  })
})
