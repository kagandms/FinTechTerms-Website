import ProfilePageClient from '@/app/profile/ProfilePageClient';
import type { LearningStatsActionResult } from '@/types/gamification';
import type { ReactElement } from 'react';
import { AUTH_REQUIRED_MESSAGE } from '@/lib/auth/session';
import { createApiError } from '@/lib/supabaseUtils';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

const createGuestLearningStats = (): LearningStatsActionResult => ({
    ok: false,
    error: createApiError('UNAUTHORIZED', AUTH_REQUIRED_MESSAGE, 401).error,
});

export default function ProfilePage(): ReactElement {
    return (
        <ProfilePageClient
            initialProfileData={null}
            learningStats={createGuestLearningStats()}
            profileWarningCode={null}
        />
    );
}
