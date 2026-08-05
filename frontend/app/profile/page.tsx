'use client';

import { PageWrapper } from '@/components/layout/PageWrapper';
import { ProfileWizard } from '@/components/forms/ProfileWizard';
import { GlowCard } from '@/components/canvas/GlowCard';

export default function ProfilePage() {
  return (
    <PageWrapper className="p-6 lg:p-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-zinc-100">Profile setup</h1>
          <p className="mt-2 text-zinc-400">
            Tell the agent about your background, preferences, and documents.
          </p>
        </div>
        <GlowCard>
          <ProfileWizard />
        </GlowCard>
      </div>
    </PageWrapper>
  );
}
