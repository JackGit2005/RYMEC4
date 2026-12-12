import { Badge } from '@/components/ui/badge'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { PROVENANCE_META, type Provenance } from '@/lib/provenance'

/** Every piece of displayed data must carry one of these labels (data-integrity rule). */
export function DataProvenanceBadge({ kind }: { kind: Provenance }) {
  const meta = PROVENANCE_META[kind]
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Badge variant={kind} tabIndex={0}>
          {meta.label}
        </Badge>
      </TooltipTrigger>
      <TooltipContent>{meta.help}</TooltipContent>
    </Tooltip>
  )
}
