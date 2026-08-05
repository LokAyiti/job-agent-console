'use client';

import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Loader2, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/components/ui/use-toast';
import { getProfile, saveProfile } from '@/lib/api';
import type { Education, PersonalInfo, Preferences, Profile } from '@/lib/types';

const emptyProfile: Profile = {
  personal_info: { name: '', email: '' },
  preferences: { target_roles: [], target_locations: [] },
  skills: [],
  experience_highlights: [],
  education: [],
};

const steps = ['Personal', 'Preferences', 'Skills & Experience', 'Assets', 'Review'];

export function ProfileWizard() {
  const { toast } = useToast();
  const [step, setStep] = useState(0);
  const [profile, setProfile] = useState<Profile>(emptyProfile);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    getProfile()
      .then((p) => {
        if (p) setProfile(p);
      })
      .catch(() => {
        toast({ title: 'Warning', description: 'Could not load profile. Using blank form.' });
      })
      .finally(() => setLoading(false));
  }, [toast]);

  const updatePersonal = (patch: Partial<PersonalInfo>) => {
    setProfile((p) => ({ ...p, personal_info: { ...p.personal_info, ...patch } }));
  };

  const updatePreferences = (patch: Partial<Preferences>) => {
    setProfile((p) => ({ ...p, preferences: { ...p.preferences, ...patch } }));
  };

  const parseList = (value: string) =>
    value
      .split(/\n|,/)
      .map((s) => s.trim())
      .filter(Boolean);

  const validate = () => {
    const next: Record<string, string> = {};
    if (!profile.personal_info.name.trim()) next.name = 'Name is required';
    if (!/^\S+@\S+\.\S+$/.test(profile.personal_info.email)) next.email = 'Valid email is required';
    if (profile.preferences.target_roles.length === 0) next.target_roles = 'Add at least one target role';
    if (profile.preferences.target_locations.length === 0) next.target_locations = 'Add at least one location';
    if (profile.skills.length === 0) next.skills = 'Add at least one skill';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleNext = () => {
    if (step === 4) return;
    if (validate()) setStep((s) => Math.min(s + 1, 4));
  };

  const handleSave = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      await saveProfile(profile);
      toast({ title: 'Profile saved', description: 'Your profile is ready for the agent.' });
      setStep(0);
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Save failed',
        description: err instanceof Error ? err.message : 'Unknown error',
      });
    } finally {
      setSaving(false);
    }
  };

  const addEducation = () => {
    setProfile((p) => ({ ...p, education: [...(p.education ?? []), { degree: '', institution: '' }] }));
  };

  const updateEducation = (index: number, patch: Partial<Education>) => {
    setProfile((p) => ({
      ...p,
      education: p.education?.map((e, i) => (i === index ? { ...e, ...patch } : e)),
    }));
  };

  const removeEducation = (index: number) => {
    setProfile((p) => ({ ...p, education: p.education?.filter((_, i) => i !== index) }));
  };

  const renderStep = () => {
    switch (step) {
      case 0:
        return (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="name">Full name</Label>
              <Input
                id="name"
                value={profile.personal_info.name}
                onChange={(e) => updatePersonal({ name: e.target.value })}
                aria-invalid={!!errors.name}
              />
              {errors.name && <p className="text-xs text-red-400">{errors.name}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={profile.personal_info.email}
                onChange={(e) => updatePersonal({ email: e.target.value })}
                aria-invalid={!!errors.email}
              />
              {errors.email && <p className="text-xs text-red-400">{errors.email}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Phone</Label>
              <Input
                id="phone"
                value={profile.personal_info.phone ?? ''}
                onChange={(e) => updatePersonal({ phone: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="linkedin">LinkedIn URL</Label>
              <Input
                id="linkedin"
                value={profile.personal_info.linkedin ?? ''}
                onChange={(e) => updatePersonal({ linkedin: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="location">Current location</Label>
              <Input
                id="location"
                value={profile.personal_info.location ?? ''}
                onChange={(e) => updatePersonal({ location: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="work_authorization">Work authorization</Label>
              <Input
                id="work_authorization"
                value={profile.personal_info.work_authorization ?? ''}
                onChange={(e) => updatePersonal({ work_authorization: e.target.value })}
                placeholder="e.g. US Citizen, H-1B"
              />
            </div>
          </div>
        );
      case 1:
        return (
          <div className="grid gap-4">
            <div className="space-y-2">
              <Label htmlFor="target_roles">Target roles (comma or newline separated)</Label>
              <textarea
                id="target_roles"
                rows={3}
                className="w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                value={profile.preferences.target_roles.join('\n')}
                onChange={(e) => updatePreferences({ target_roles: parseList(e.target.value) })}
              />
              {errors.target_roles && <p className="text-xs text-red-400">{errors.target_roles}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="target_locations">Target locations</Label>
              <textarea
                id="target_locations"
                rows={2}
                className="w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                value={profile.preferences.target_locations.join('\n')}
                onChange={(e) => updatePreferences({ target_locations: parseList(e.target.value) })}
              />
              {errors.target_locations && <p className="text-xs text-red-400">{errors.target_locations}</p>}
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="salary_floor">Salary floor (USD)</Label>
                <Input
                  id="salary_floor"
                  type="number"
                  value={profile.preferences.salary_floor_usd ?? ''}
                  onChange={(e) => updatePreferences({ salary_floor_usd: Number(e.target.value) || undefined })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="remote">Remote preference</Label>
                <Select
                  value={profile.preferences.remote_preference ?? 'any'}
                  onValueChange={(v) => updatePreferences({ remote_preference: v as Preferences['remote_preference'] })}
                >
                  <SelectTrigger id="remote">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="any">Any</SelectItem>
                    <SelectItem value="remote_only">Remote only</SelectItem>
                    <SelectItem value="hybrid">Hybrid</SelectItem>
                    <SelectItem value="onsite">On-site</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="relocate">Willing to relocate?</Label>
                <Select
                  value={profile.preferences.willing_to_relocate ? 'yes' : 'no'}
                  onValueChange={(v) => updatePreferences({ willing_to_relocate: v === 'yes' })}
                >
                  <SelectTrigger id="relocate">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="yes">Yes</SelectItem>
                    <SelectItem value="no">No</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        );
      case 2:
        return (
          <div className="grid gap-4">
            <div className="space-y-2">
              <Label htmlFor="skills">Skills (comma or newline separated)</Label>
              <textarea
                id="skills"
                rows={4}
                className="w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                value={profile.skills.join('\n')}
                onChange={(e) => setProfile((p) => ({ ...p, skills: parseList(e.target.value) }))}
              />
              {errors.skills && <p className="text-xs text-red-400">{errors.skills}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="experience">Experience highlights (comma or newline separated)</Label>
              <textarea
                id="experience"
                rows={4}
                className="w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                value={(profile.experience_highlights ?? []).join('\n')}
                onChange={(e) => setProfile((p) => ({ ...p, experience_highlights: parseList(e.target.value) }))}
              />
            </div>
          </div>
        );
      case 3:
        return (
          <div className="grid gap-4">
            <div className="space-y-2">
              <Label htmlFor="resume_pdf">Base resume PDF path / URL</Label>
              <Input
                id="resume_pdf"
                value={profile.assets?.base_resume_pdf ?? ''}
                onChange={(e) =>
                  setProfile((p) => ({
                    ...p,
                    assets: { ...(p.assets ?? {}), base_resume_pdf: e.target.value },
                  }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="resume_dir">Base resume directory</Label>
              <Input
                id="resume_dir"
                value={profile.assets?.base_resume_dir ?? ''}
                onChange={(e) =>
                  setProfile((p) => ({
                    ...p,
                    assets: { ...(p.assets ?? {}), base_resume_dir: e.target.value },
                  }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cover_letter_dir">Cover letter directory</Label>
              <Input
                id="cover_letter_dir"
                value={profile.assets?.base_cover_letter_dir ?? ''}
                onChange={(e) =>
                  setProfile((p) => ({
                    ...p,
                    assets: { ...(p.assets ?? {}), base_cover_letter_dir: e.target.value },
                  }))
                }
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Education</Label>
                <Button type="button" variant="outline" size="sm" onClick={addEducation}>
                  <Plus className="mr-1 h-3 w-3" /> Add
                </Button>
              </div>
              <div className="space-y-2">
                {(profile.education ?? []).map((edu, i) => (
                  <div key={i} className="grid gap-2 rounded-lg border border-zinc-800 p-3 sm:grid-cols-4">
                    <Input
                      placeholder="Degree"
                      value={edu.degree ?? ''}
                      onChange={(e) => updateEducation(i, { degree: e.target.value })}
                    />
                    <Input
                      placeholder="Institution"
                      value={edu.institution ?? ''}
                      onChange={(e) => updateEducation(i, { institution: e.target.value })}
                    />
                    <Input
                      placeholder="Year"
                      value={edu.year ?? ''}
                      onChange={(e) => updateEducation(i, { year: e.target.value })}
                    />
                    <Button variant="ghost" size="sm" onClick={() => removeEducation(i)}>
                      <Trash2 className="h-4 w-4 text-red-400" />
                    </Button>
                  </div>
                ))}
                {(profile.education ?? []).length === 0 && (
                  <p className="text-sm text-zinc-500">No education entries yet.</p>
                )}
              </div>
            </div>
          </div>
        );
      case 4:
        return (
          <div className="space-y-4 text-sm text-zinc-300">
            <p>
              <span className="text-zinc-500">Name:</span> {profile.personal_info.name}
            </p>
            <p>
              <span className="text-zinc-500">Email:</span> {profile.personal_info.email}
            </p>
            <p>
              <span className="text-zinc-500">Target roles:</span>{' '}
              {profile.preferences.target_roles.join(', ')}
            </p>
            <p>
              <span className="text-zinc-500">Locations:</span>{' '}
              {profile.preferences.target_locations.join(', ')}
            </p>
            <p>
              <span className="text-zinc-500">Skills:</span> {profile.skills.join(', ')}
            </p>
            <p>
              <span className="text-zinc-500">Experience highlights:</span>{' '}
              {(profile.experience_highlights ?? []).join('; ')}
            </p>
          </div>
        );
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        {steps.map((label, i) => (
          <button
            key={label}
            onClick={() => i < step && setStep(i)}
            className="flex flex-1 flex-col items-center gap-2"
            disabled={i >= step}
            aria-current={i === step ? 'step' : undefined}
          >
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold ${
                i <= step ? 'bg-indigo-600 text-white' : 'bg-zinc-800 text-zinc-500'
              }`}
            >
              {i + 1}
            </div>
            <span className="hidden text-xs sm:inline">{label}</span>
          </button>
        ))}
      </div>

      <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-6">{renderStep()}</div>

      <div className="flex justify-between">
        <Button variant="outline" onClick={() => setStep((s) => Math.max(s - 1, 0))} disabled={step === 0}>
          <ChevronLeft className="mr-2 h-4 w-4" /> Back
        </Button>
        {step < 4 ? (
          <Button onClick={handleNext}>
            Next <ChevronRight className="ml-2 h-4 w-4" />
          </Button>
        ) : (
          <Button onClick={handleSave} disabled={saving}>
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save profile
          </Button>
        )}
      </div>
    </div>
  );
}
