import { Bot, PlayCircle, Terminal } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import type { PipelineStatusResponse } from '@/lib/types';

interface PipelineStatusProps {
  run?: PipelineStatusResponse | null;
  loading?: boolean;
}

const statusMap: Record<string, { label: string; icon: typeof PlayCircle; variant: React.ComponentProps<typeof Badge>['variant'] }> = {
  queued: { label: 'Queued', icon: Bot, variant: 'secondary' },
  running: { label: 'Running', icon: PlayCircle, variant: 'default' },
  completed: { label: 'Completed', icon: Bot, variant: 'success' },
  failed: { label: 'Failed', icon: Bot, variant: 'destructive' },
};

export function PipelineStatus({ run, loading }: PipelineStatusProps) {
  const status = run ? statusMap[run.status] : statusMap.queued;
  const Icon = status.icon;

  return (
    <Card className="border-zinc-800 bg-zinc-900/60">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-base">Pipeline status</CardTitle>
        {loading ? (
          <Skeleton className="h-6 w-20" />
        ) : (
          <Badge variant={status.variant} className="gap-1">
            <Icon className="h-3 w-3" />
            {status.label}
          </Badge>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {loading ? (
          <>
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
          </>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-lg bg-zinc-950 p-3">
                <p className="text-xs text-zinc-500">Jobs processed</p>
                <p className="text-xl font-semibold text-zinc-100">{run?.jobs_processed ?? 0}</p>
              </div>
              <div className="rounded-lg bg-zinc-950 p-3">
                <p className="text-xs text-zinc-500">Jobs submitted</p>
                <p className="text-xl font-semibold text-zinc-100">{run?.jobs_submitted ?? 0}</p>
              </div>
            </div>
            {run && run.dry_run && (
              <Badge variant="warning" className="w-fit">
                Dry run active
              </Badge>
            )}
            {run && run.message && (
              <div className="rounded-lg border border-red-900/50 bg-red-950/30 p-3">
                <div className="flex items-center gap-2 text-red-400">
                  <Terminal className="h-4 w-4" />
                  <p className="text-sm font-medium">{run.message}</p>
                </div>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
