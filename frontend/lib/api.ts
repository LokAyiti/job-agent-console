import {
  type ConfigStatus,
  type EmailCheckResponse,
  type HealthResponse,
  type Job,
  type PipelineStatusResponse,
  type Profile,
  type ScoreResponse,
  type TailorResponse,
} from './types';

const isServer = typeof window === 'undefined';
const API_URL = isServer
  ? process.env.API_URL || 'http://backend_api:8000'
  : process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new ApiError(res.status, text || `Request failed: ${res.statusText}`);
  }
  if (res.status === 204) return undefined as unknown as T;
  return (await res.json()) as T;
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function getHealth(): Promise<HealthResponse> {
  return fetchJson<HealthResponse>('/api/health');
}

export async function getConfigStatus(): Promise<ConfigStatus> {
  return fetchJson<ConfigStatus>('/api/config/status');
}

export async function getDemo(): Promise<{ demo_mode: boolean }> {
  return fetchJson<{ demo_mode: boolean }>('/api/admin/demo');
}

export async function setDemo(enabled: boolean): Promise<{ demo_mode: boolean }> {
  return fetchJson<{ demo_mode: boolean }>('/api/admin/demo', {
    method: 'POST',
    body: JSON.stringify({ enabled }),
  });
}

export async function getProfile(): Promise<Profile | null> {
  try {
    const res = await fetchJson<{ profile: Profile }>('/api/profile');
    return res.profile;
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null;
    throw err;
  }
}

export async function saveProfile(profile: Profile): Promise<Profile> {
  const res = await fetchJson<{ profile: Profile }>('/api/profile', {
    method: 'POST',
    body: JSON.stringify(profile),
  });
  return res.profile;
}

export async function discoverJobs(sources: string[]): Promise<Job[]> {
  const res = await fetchJson<{ jobs: Job[]; count: number }>('/api/discover', {
    method: 'POST',
    body: JSON.stringify({ sources }),
  });
  return res.jobs;
}

export async function getJobs(): Promise<Job[]> {
  return fetchJson<Job[]>('/api/jobs');
}

export async function scoreJob(jobId: string): Promise<ScoreResponse> {
  return fetchJson<ScoreResponse>('/api/score', {
    method: 'POST',
    body: JSON.stringify({ job_id: jobId }),
  });
}

export async function tailorResume(jobId: string): Promise<TailorResponse> {
  return fetchJson<TailorResponse>('/api/tailor', {
    method: 'POST',
    body: JSON.stringify({ job_id: jobId }),
  });
}

export async function runPipeline(
  sources: string[],
  dryRun = true
): Promise<PipelineStatusResponse> {
  return fetchJson<PipelineStatusResponse>('/api/pipeline/run', {
    method: 'POST',
    body: JSON.stringify({ sources, dry_run: dryRun }),
  });
}

export async function getApplications(): Promise<Job[]> {
  return fetchJson<Job[]>('/api/applications');
}

export async function checkEmail(): Promise<EmailCheckResponse> {
  return fetchJson<EmailCheckResponse>('/api/email/check');
}

export function streamLogs(
  callback: (entry: { timestamp: string; level: string; message: string }) => void,
  onError?: (err: Error) => void
): () => void {
  const evtSource = new EventSource(`${API_URL}/api/logs/stream`);
  evtSource.onmessage = (event) => {
    try {
      callback(JSON.parse(event.data));
    } catch {
      callback({ timestamp: new Date().toISOString(), level: 'INFO', message: event.data });
    }
  };
  evtSource.onerror = (err) => {
    onError?.(new Error(`SSE error: ${err?.type ?? 'unknown'}`));
  };
  return () => evtSource.close();
}
