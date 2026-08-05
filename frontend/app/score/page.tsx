'use client';

import { useEffect, useState } from 'react';
import { Check, Loader2, Play, X } from 'lucide-react';
import { PageWrapper } from '@/components/layout/PageWrapper';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useToast } from '@/components/ui/use-toast';
import { getJobs, scoreJob } from '@/lib/api';
import type { Job, ScoreResponse } from '@/lib/types';

type Verdict = 'approve' | 'reject' | 'review';

export default function ScorePage() {
  const { toast } = useToast();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState<Record<string, boolean>>({});
  const [results, setResults] = useState<Record<string, ScoreResponse>>({});
  const [verdicts, setVerdicts] = useState<Record<string, Verdict>>({});

  useEffect(() => {
    loadJobs();
  }, []);

  const loadJobs = async () => {
    setLoading(true);
    try {
      const data = await getJobs();
      setJobs(data.filter((j) => j.status === 'pending'));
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

  const runScore = async (job: Job) => {
    setRunning((prev) => ({ ...prev, [job.id]: true }));
    try {
      const res = await scoreJob(job.id);
      setResults((prev) => ({ ...prev, [job.id]: res }));
      toast({ title: 'Scored', description: `${job.title}: ${res.score}` });
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Scoring failed',
        description: err instanceof Error ? err.message : 'Unknown error',
      });
    } finally {
      setRunning((prev) => ({ ...prev, [job.id]: false }));
    }
  };

  const setVerdict = (jobId: string, verdict: Verdict) => {
    setVerdicts((prev) => ({ ...prev, [jobId]: verdict }));
  };

  return (
    <PageWrapper className="p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-zinc-100">Fit scoring</h1>
            <p className="text-zinc-400">Score pending jobs against your profile and approve or reject them.</p>
          </div>
          <Button variant="outline" onClick={loadJobs} disabled={loading}>
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Refresh
          </Button>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Job</TableHead>
                <TableHead>Company</TableHead>
                <TableHead>Score</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Missing skills</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-zinc-500">
                    Loading...
                  </TableCell>
                </TableRow>
              ) : jobs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-zinc-500">
                    No pending jobs to score. Discover jobs first.
                  </TableCell>
                </TableRow>
              ) : (
                jobs.map((job) => {
                  const res = results[job.id];
                  return (
                    <TableRow key={job.id}>
                      <TableCell className="font-medium">
                        <a href={job.url} target="_blank" rel="noreferrer" className="hover:text-indigo-400 hover:underline">
                          {job.title}
                        </a>
                      </TableCell>
                      <TableCell>{job.company}</TableCell>
                      <TableCell>
                        {res ? (
                          <Badge variant={res.score >= 75 ? 'success' : res.score >= 50 ? 'warning' : 'destructive'}>
                            {res.score}
                          </Badge>
                        ) : (
                          '—'
                        )}
                      </TableCell>
                      <TableCell>
                        <p className="max-w-xs text-xs text-zinc-400">
                          {res?.reason ?? job.notes ?? 'Not scored yet'}
                        </p>
                      </TableCell>
                      <TableCell>
                        <div className="flex max-w-xs flex-wrap gap-1">
                          {(res?.missing_skills ?? []).map((s) => (
                            <Badge key={s} variant="outline" className="text-xs">
                              {s}
                            </Badge>
                          ))}
                          {(res?.missing_skills ?? []).length === 0 && '—'}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {!res ? (
                            <Button size="sm" onClick={() => runScore(job)} disabled={running[job.id]}>
                              {running[job.id] && <Loader2 className="mr-2 h-3 w-3 animate-spin" />}
                              <Play className="mr-1 h-3 w-3" /> Score
                            </Button>
                          ) : (
                            <>
                              <Button
                                size="sm"
                                variant={verdicts[job.id] === 'approve' ? 'default' : 'outline'}
                                onClick={() => setVerdict(job.id, 'approve')}
                              >
                                <Check className="mr-1 h-3 w-3" /> Approve
                              </Button>
                              <Button
                                size="sm"
                                variant={verdicts[job.id] === 'reject' ? 'destructive' : 'outline'}
                                onClick={() => setVerdict(job.id, 'reject')}
                              >
                                <X className="mr-1 h-3 w-3" /> Reject
                              </Button>
                            </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </PageWrapper>
  );
}
