export interface PersonalInfo {
  name: string;
  email: string;
  phone?: string;
  linkedin?: string;
  location?: string;
  work_authorization?: string;
}

export interface Preferences {
  target_roles: string[];
  target_locations: string[];
  salary_floor_usd?: number;
  remote_preference?: 'any' | 'remote_only' | 'hybrid' | 'onsite';
  willing_to_relocate?: boolean;
  fabrication_tolerance?: 'none' | 'moderate' | 'aggressive';
  greenhouse_boards?: string[];
  lever_sites?: string[];
  universal_urls?: string[];
}

export interface Assets {
  base_resume_dir?: string;
  base_resume_template?: string;
  base_resume_pdf?: string;
  base_cover_letter_dir?: string;
}

export interface Education {
  degree?: string;
  institution?: string;
  year?: string;
}

export interface Profile {
  personal_info: PersonalInfo;
  preferences: Preferences;
  assets?: Assets;
  skills: string[];
  experience_highlights?: string[];
  education?: Education[];
}

export type ApplicationStatus =
  | 'pending'
  | 'queued'
  | 'in_progress'
  | 'submitted'
  | 'failed'
  | 'duplicate'
  | 'responded'
  | 'needs_human';

export interface Job {
  id: string;
  title: string;
  company: string;
  url: string;
  location?: string;
  description?: string;
  requirements?: string;
  source?: string;
  platform?: string;
  status: ApplicationStatus;
  fit_score?: number;
  resume_path?: string;
  notes?: string;
  error_message?: string;
  retry_count?: number;
  date_applied?: string;
  created_at?: string;
  updated_at?: string;
  shortlisted?: boolean;
}

export interface ScoreResponse {
  job_id: string;
  score: number;
  reason: string;
  missing_skills: string[];
}

export interface TailorResponse {
  job_id: string;
  resume_path: string;
  success: boolean;
  message?: string;
}

export type PipelineStatus = 'queued' | 'running' | 'completed' | 'failed';

export interface PipelineStatusResponse {
  run_id: string;
  status: PipelineStatus;
  sources: string[];
  dry_run: boolean;
  created_at: string;
  updated_at?: string;
  jobs_processed: number;
  jobs_submitted: number;
  jobs_failed: number;
  message?: string;
}

export interface EmailStatusUpdate {
  job_id: string;
  new_status: ApplicationStatus;
  reason: string;
}

export interface EmailDraft {
  job_id: string;
  to: string;
  subject: string;
  body: string;
  provider: string;
}

export interface EmailCheckResponse {
  updates: EmailStatusUpdate[];
  drafts: EmailDraft[];
  demo: boolean;
}

export interface HealthCheck {
  status: 'ok' | 'error' | 'warning';
  message?: string;
}

export interface HealthResponse {
  status: string;
  version: string;
  demo_mode: boolean;
  uptime_seconds: number;
  checks: Record<string, HealthCheck>;
}

export interface IntegrationStatus {
  configured: boolean;
  healthy: boolean;
  message?: string;
}

export interface ConfigStatus {
  demo_mode: boolean;
  environment: string;
  profile_loaded: boolean;
  captcha_configured: boolean;
  gmail_configured: boolean;
  outlook_configured: boolean;
  google_sync_configured: boolean;
  scrapling_configured: boolean;
  auto_submit_enabled: boolean;
  has_login_credentials: boolean;
  integrations: Record<string, IntegrationStatus>;
  secrets_masked: Record<string, string>;
}

export interface LogEntry {
  timestamp: string;
  level: 'INFO' | 'WARN' | 'ERROR' | 'DEBUG';
  message: string;
}
