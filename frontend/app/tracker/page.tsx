'use client';

import { useEffect, useMemo, useState } from 'react';
import { Loader2, RefreshCw, Search } from 'lucide-react';
import { PageWrapper } from '@/components/layout/PageWrapper';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useToast } from '@/components/ui/use-toast';
import { getApplications } from '@/lib/api';
import type { ApplicationStatus, Job } from '@/lib/types';
import { formatDate } from '@/lib/utils';

const statuses: ApplicationStatus[] = [
  'submitted',
  'queued',
  'failed',
  'duplicate',
  'responded',
  'needs_human',
];

const statusVariant: Record<ApplicationStatus, React.ComponentProps<typeof Badge>['variant']> = {
  pending: 'secondary',
  queued: 'default',
  in_progress: 'default',
  submitted: 'success',
  failed: 'destructive',
  duplicate: 'warning',
  responded: 'success',
  needs_human: 'warning',
};

export default function TrackerPage() {
  const { toast } = useToast();
  const [apps, setApps] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<ApplicationStatus | 'all'>('all');

  useEffect(() => {
    load();
  }, []);

  const load = async () => {
    setLoading(true);
    try {
      const data = await getApplications();
      setApps(data);
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Failed to load applications',
        description: err instanceof Error ? err.message : 'Unknown error',
      });
    } finally {
      setLoading(false);
    }
  };

  const filtered = useMemo(() => {
    const q = query.toLowerCase();
    return apps.filter((a) => {
      const matchesQuery =
        a.title.toLowerCase().includes(q) ||
        a.company.toLowerCase().includes(q) ||
        (a.notes ?? '').toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'all' || a.status === statusFilter;
      return matchesQuery && matchesStatus;
    });
  }, [apps, query, statusFilter]);

  return (
    <PageWrapper className="p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-zinc-100">Applications tracker</h1>
            <p className="text-zinc-400">Track every application and its current status.</p>
          </div>
          <Button variant="outline" onClick={load} disabled={loading}>
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            <RefreshCw className="mr-2 h-4 w-4" /> Refresh
          </Button>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <Input
              placeholder="Search applications..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select
            value={statusFilter}
            onValueChange={(v) => setStatusFilter(v as ApplicationStatus | 'all')}
          >
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Filter status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {statuses.map((s) => (
                <SelectItem key={s} value={s}>
                  {s.replace('_', ' ')}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Status</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>Company</TableHead>
                <TableHead>Title</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Notes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-zinc-500">
                    Loading...
                  </TableCell>
                </TableRow>
              ) : filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-zinc-500">
                    No applications found.
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((app) => (
                  <TableRow key={app.id}>
                    <TableCell>
                      <Badge variant={statusVariant[app.status]}>{app.status.replace('_', ' ')}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{app.platform ?? app.source}</Badge>
                    </TableCell>
                    <TableCell>{app.company}</TableCell>
                    <TableCell className="font-medium">
                      <a href={app.url} target="_blank" rel="noreferrer" className="hover:text-indigo-400 hover:underline">
                        {app.title}
                      </a>
                    </TableCell>
                    <TableCell>{formatDate(app.updated_at ?? app.created_at)}</TableCell>
                    <TableCell className="max-w-xs truncate text-zinc-400">{app.notes ?? '—'}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </PageWrapper>
  );
}
