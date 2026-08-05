'use client';

import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle,
  Clock,
  Inbox,
  Loader2,
  Search,
  Send,
  TrendingUp,
} from 'lucide-react';
import { PageWrapper } from '@/components/layout/PageWrapper';
import { KpiCard } from '@/components/dashboard/KpiCard';
import { ActivityTimeline } from '@/components/dashboard/ActivityTimeline';
import { PipelineStatus } from '@/components/dashboard/PipelineStatus';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { getApplications, getConfigStatus, getJobs } from '@/lib/api';
import { useToast } from '@/components/ui/use-toast';
import type { ConfigStatus, Job } from '@/lib/types';

export default function DashboardPage() {
  const { toast } = useToast();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [apps, setApps] = useState<Job[]>([]);
  const [config, setConfig] = useState<ConfigStatus | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getJobs().catch(() => []), getApplications().catch(() => []), getConfigStatus().catch(() => null)])
      .then(([j, a, c]) => {
        setJobs(j);
        setApps(a);
        setConfig(c);
      })
      .catch((err) => {
        toast({
          variant: 'destructive',
          title: 'Failed to load dashboard',
          description: err instanceof Error ? err.message : 'Unknown error',
        });
      })
      .finally(() => setLoading(false));
  }, [toast]);

  const counts = {
    found: jobs.length,
    scored: jobs.filter((j) => typeof j.fit_score === 'number').length,
    queued: apps.filter((a) => a.status === 'queued').length,
    submitted: apps.filter((a) => a.status === 'submitted').length,
    review: apps.filter((a) => a.status === 'needs_human').length,
    replies: apps.filter((a) => a.status === 'responded').length,
  };

  const events = [
    {
      id: '1',
      type: 'discover' as const,
      message: `Discovery found ${counts.found} jobs`,
      timestamp: new Date().toISOString(),
    },
    {
      id: '2',
      type: 'score' as const,
      message: `${counts.scored} jobs scored and ranked`,
      timestamp: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
    },
    {
      id: '3',
      type: 'tailor' as const,
      message: `${apps.filter((a) => a.status === 'queued').length} tailored packages ready`,
      timestamp: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
    },
  ];

  const unhealthyIntegrations = Object.entries(config?.integrations ?? {}).filter(
    ([, v]) => !v.healthy
  );

  return (
    <PageWrapper className="p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-zinc-100">Dashboard</h1>
            <p className="text-zinc-400">Overview of your job search pipeline.</p>
          </div>
          <Button variant="outline" onClick={() => window.location.reload()}>
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Refresh
          </Button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <KpiCard title="Jobs found" value={counts.found} icon={Search} loading={loading} />
          <KpiCard title="Jobs scored" value={counts.scored} icon={TrendingUp} loading={loading} />
          <KpiCard title="Queued" value={counts.queued} icon={Clock} loading={loading} />
          <KpiCard title="Submitted" value={counts.submitted} icon={Send} loading={loading} />
          <KpiCard title="Needs review" value={counts.review} icon={AlertTriangle} loading={loading} />
          <KpiCard title="Recruiter replies" value={counts.replies} icon={Inbox} loading={loading} />
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <ActivityTimeline events={events} loading={loading} />
          </div>
          <div className="space-y-6">
            <PipelineStatus loading={loading} />
            <Card className="border-zinc-800 bg-zinc-900/60">
              <CardHeader>
                <CardTitle className="text-base">Environment health</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {loading ? (
                  <p className="text-sm text-zinc-500">Loading...</p>
                ) : unhealthyIntegrations.length === 0 ? (
                  <div className="flex items-center gap-2 text-emerald-400">
                    <CheckCircle className="h-4 w-4" />
                    <span className="text-sm">All integrations healthy</span>
                  </div>
                ) : (
                  unhealthyIntegrations.map(([name, status]) => (
                    <div key={name} className="flex items-center justify-between rounded-lg bg-zinc-950 p-3">
                      <span className="text-sm text-zinc-300">{name}</span>
                      <Badge variant={status.configured ? 'warning' : 'destructive'}>
                        {status.configured ? 'Unhealthy' : 'Not configured'}
                      </Badge>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </PageWrapper>
  );
}
