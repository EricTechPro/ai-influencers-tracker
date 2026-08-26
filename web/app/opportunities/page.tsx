import {
  channelAvatarUrl,
  loadChannels,
  loadOpportunities,
  loadTopicPages,
  videosById,
} from "@/lib/bundles"
import { oppRowModels } from "@/lib/opportunity"
import { OpportunityTable } from "@/components/opportunity-table"
import { SectionKicker } from "@/components/section-kicker"

export const dynamic = "force-dynamic"

export default function OpportunitiesPage() {
  const models = oppRowModels(
    loadOpportunities().rows,
    loadTopicPages().topics,
    loadChannels().channels,
    videosById,
    channelAvatarUrl,
  )

  return (
    <section className="breakout">
      <SectionKicker label="WHAT TO MAKE NEXT" cap={`${models.length} synthesized topics`} />
      <OpportunityTable models={models} />
    </section>
  )
}
