'use client';

import { useEffect, useState } from 'react';
import { Download, FileText, Loader2, Sparkles } from 'lucide-react';
import { PageWrapper } from '@/components/layout/PageWrapper';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/components/ui/use-toast';
import { getJobs, getProfile, tailorResume } from '@/lib/api';
import type { Job, Profile, TailorResponse } from '@/lib/types';

export default function TailorPage() {
  const { toast } = useToast();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [selectedJobId, setSelectedJobId] = useState('');
  const [result, setResult] = useState<TailorResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    Promise.all([getJobs(), getProfile()])
      .then(([j, p]) => {
        setJobs(j.filter((job) => (job.fit_score ?? 0) >= 50));
        setProfile(p);
        if (j[0]) setSelectedJobId(j[0].id);
      })
      .catch((err) => {
        toast({
          variant: 'destructive',
          title: 'Failed to load data',
          description: err instanceof Error ? err.message : 'Unknown error',
        });
      })
      .finally(() => setLoading(false));
  }, [toast]);

  const selectedJob = jobs.find((j) => j.id === selectedJobId);

  const handleTailor = async () => {
    if (!selectedJobId) return;
    setRunning(true);
    setResult(null);
    try {
      const res = await tailorResume(selectedJobId);
      setResult(res);
      toast({ title: 'Tailored', description: res.success ? 'Resume generated.' : res.message });
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Tailoring failed',
        description: err instanceof Error ? err.message : 'Unknown error',
      });
    } finally {
      setRunning(false);
    }
  };

  return (
    <PageWrapper className="p-6 lg:p-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-zinc-100">Resume tailoring</h1>
          <p className="text-zinc-400">Generate a tailored resume for a selected job.</p>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-1">
            <Card className="border-zinc-800 bg-zinc-900/60">
              <CardHeader>
                <CardTitle className="text-base">Base resume</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {loading ? (
                  <p className="text-sm text-zinc-500">Loading...</p>
                ) : (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="base-resume">Resume PDF</Label>
                      <Input
                        id="base-resume"
                        value={profile?.assets?.base_resume_pdf ?? ''}
                        readOnly
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="base-template">Template</Label>
                      <Input
                        id="base-template"
                        value={profile?.assets?.base_resume_template ?? 'default.tex'}
                        readOnly
                      />
                    </div>
                    <div className="rounded-lg bg-zinc-950 p-3">
                      <p className="text-xs text-zinc-500">Top skills detected</p>
                      <div className="mt-2 flex flex-wrap gap-1">
                        {(profile?.skills ?? []).slice(0, 12).map((s) => (
                          <Badge key={s} variant="secondary" className="text-xs">
                            {s}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6 lg:col-span-2">
            <Card className="border-zinc-800 bg-zinc-900/60">
              <CardHeader>
                <CardTitle className="text-base">Target job</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="job-select">Select a job</Label>
                  <select
                    id="job-select"
                    value={selectedJobId}
                    onChange={(e) => {
                      setSelectedJobId(e.target.value);
                      setResult(null);
                    }}
                    className="w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                  >
                    {jobs.map((job) => (
                      <option key={job.id} value={job.id}>
                        {job.title} @ {job.company}
                      </option>
                    ))}
                  </select>
                </div>

                {selectedJob && (
                  <div className="rounded-lg bg-zinc-950 p-4 text-sm text-zinc-300">
                    <p>
                      <span className="text-zinc-500">Company:</span> {selectedJob.company}
                    </p>
                    <p>
                      <span className="text-zinc-500">Location:</span> {selectedJob.location ?? '—'}
                    </p>
                    <p>
                      <span className="text-zinc-500">Requirements:</span> {selectedJob.requirements ?? '—'}
                    </p>
                  </div>
                )}

                <Button onClick={handleTailor} disabled={running || !selectedJobId}>
                  {running && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  <Sparkles className="mr-2 h-4 w-4" />
                  Generate tailored resume
                </Button>

                {result && (
                  <div className="space-y-4 rounded-lg border border-indigo-900/50 bg-indigo-950/20 p-4">
                    <div className="flex items-center gap-2">
                      <FileText className="h-5 w-5 text-indigo-400" />
                      <h3 className="font-semibold text-zinc-100">
                        {result.success ? 'Tailored resume ready' : 'Tailoring failed'}
                      </h3>
                    </div>
                    <div className="grid gap-2 text-sm text-zinc-300">
                      <p>
                        <span className="text-zinc-500">Path:</span>{' '}
                        <code className="rounded bg-zinc-950 px-1 py-0.5 text-xs">{result.resume_path}</code>
                      </p>
                      {result.message && <p className="text-zinc-400">{result.message}</p>}
                    </div>
                    {result.success && (
                      <a href={`/api/download?path=${encodeURIComponent(result.resume_path)}`} download>
                        <Button variant="outline" size="sm">
                          <Download className="mr-2 h-4 w-4" /> Download
                        </Button>
                      </a>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </PageWrapper>
  );
}
