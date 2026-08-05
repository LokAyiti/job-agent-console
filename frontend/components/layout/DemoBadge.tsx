import { Info } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

interface DemoBadgeProps {
  demoMode?: boolean;
}

export function DemoBadge({ demoMode }: DemoBadgeProps) {
  if (!demoMode) return null;
  return (
    <Badge variant="warning" className="gap-1">
      <Info className="h-3 w-3" />
      Demo mode
    </Badge>
  );
}
