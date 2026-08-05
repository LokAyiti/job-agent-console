'use client';

import { useEffect, useMemo, useState } from 'react';
import { Bookmark, Loader2, RefreshCw, Search } from 'lucide-react';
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
import { discoverJobs, getJobs } from '@/lib/api';
import type { Job } from '@/lib/types';

const sources = ['greenhouse', 'lever', 'workday', 'universal', 'demo'];

export default function DiscoverPage() {
  const { toast } = useToast();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [selectedSources, setSelectedSources] = useState<string[]>(['demo']);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<'newest' | 'score' | 'company'>('newest');

  useEffect(() => {
    loadJobs();
  }, []);

  const loadJobs = async () => {
    setLoading(true);
    try {
      const data = await getJobs();
      setJobs(data);
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Failed to load jobs',
        description: err instanceof Error ? err.message : 'Unknown error',
      });
    } finally {
      setLoading(false);
    }
  };

  const runDiscovery = async () => {
    setRunning(true);
    try {
      const data = await discoverJobs(selectedSources);
      setJobs(data);
      toast({ title: 'Discovery complete', description: `Found ${data.length} jobs.` });
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Discovery failed',
        description: err instanceof Error ? err.message : 'Unknown error',
      });
    } finally {
      setRunning(false);
    }
  };

  const toggleShortlist = (id: string) => {
    setJobs((prev) => prev.map((j) => (j.id === id ? { ...j, shortlisted: !j.shortlisted } : j)));
  };

  const filtered = useMemo(() => {
    const q = query.toLowerCase();
    let data = jobs.filter(
      (j) =>
        j.title.toLowerCase().includes(q) ||
        j.company.toLowerCase().includes(q) ||
        (j.location ?? '').toLowerCase().includes(q)
    );
    if (sort === 'score') data = [...data].sort((a, b) => (b.fit_score ?? 0) - (a.fit_score ?? 0));
    if (sort === 'company') data = [...data].sort((a, b) => a.company.localeCompare(b.company));
    return data;
  }, [jobs, query, sort]);

  return (
    <PageWrapper className="p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-zinc-100">Job discovery</h1>
          <p className="text-zinc-400">Find roles from configured sources.</p>
        </div>

        <div className="flex flex-col gap-4 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            {sources.map((s) => {
              const active = selectedSources.includes(s);
              return (
                <Button
                  key={s}
                  variant={active ? 'default' : 'outline'}
                  size="sm"
                  onClick={() =>
                    setSelectedSources((prev) =>
                      active ? prev.filter((x) => x !== s) : [...prev, s]
                    )
                  }
                >
                  {s}
                </Button>
              );
            })}
          </div>
          <Button onClick={runDiscovery} disabled={running || selectedSources.length === 0}>
            {running && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Run discovery
          </Button>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <Input
              placeholder="Search jobs, companies, locations..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={sort} onValueChange={(v) => setSort(v as typeof sort)}>
            <SelectTrigger className="w-[160px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Newest</SelectItem>
              <SelectItem value="score">Highest score</SelectItem>
              <SelectItem value="company">Company</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="icon" onClick={loadJobs} disabled={loading}>
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </Button>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Company</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>Score</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-zinc-500">
                    Loading jobs...
                  </TableCell>
                </TableRow>
              ) : filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-zinc-500">
                    No jobs found. Run discovery to populate the list.
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((job) => (
                  <TableRow key={job.id}>
                    <TableCell className="font-medium">
                      <a href={job.url} target="_blank" rel="noreferrer" className="hover:text-indigo-400 hover:underline">
                        {job.title}
                      </a>
                    </TableCell>
                    <TableCell>{job.company}</TableCell>
                    <TableCell>{job.location ?? '—'}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{job.platform ?? job.source}</Badge>
                    </TableCell>
                    <TableCell>
                      {job.fit_score !== undefined ? (
                        <Badge variant={job.fit_score >= 75 ? 'success' : job.fit_score >= 50 ? 'warning' : 'destructive'}>
                          {job.fit_score}
                        </Badge>
                      ) : (
                        '—'
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => toggleShortlist(job.id)}
                        aria-label={job.shortlisted ? 'Remove from shortlist' : 'Add to shortlist'}
                      >
                        <Bookmark
                          className={`h-4 w-4 ${job.shortlisted ? 'fill-indigo-400 text-indigo-400' : 'text-zinc-500'}`}
                        />
                      </Button>
                    </TableCell>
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
