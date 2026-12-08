import { Badge } from '@/components/ui/badge';
import type { CampaignStatus } from '@/types/api';

export function CampaignStatusBadge({ status }: { status: CampaignStatus }) {
  const variant = (() => {
    switch (status) {
      case 'ACTIVE':
        return 'success' as const;
      case 'SCHEDULED':
      case 'DRAFT':
        return 'default' as const;
      case 'PAUSED':
      case 'COMPLETED':
        return 'secondary' as const;
      case 'CANCELLED':
        return 'destructive' as const;
      case 'ARCHIVED':
        return 'outline' as const;
    }
  })();

  return <Badge variant={variant}>{status}</Badge>;
}
