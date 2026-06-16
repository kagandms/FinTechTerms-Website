import React from 'react';
import { render } from '@testing-library/react';

const mockCreateOptionalClient = jest.fn();
const mockSafeGetSupabaseUser = jest.fn();
const profilePageClientSpy = jest.fn();

jest.mock('@/utils/supabase/server', () => ({
    createOptionalClient: () => mockCreateOptionalClient(),
}));

jest.mock('@/lib/auth/session', () => ({
    AUTH_REQUIRED_MESSAGE: 'Authentication required',
    safeGetSupabaseUser: (...args: unknown[]) => mockSafeGetSupabaseUser(...args),
}));

jest.mock('@/app/profile/ProfilePageClient', () => ({
    __esModule: true,
    default: (props: unknown) => {
        profilePageClientSpy(props);
        return <div data-testid="profile-page-client" />;
    },
}));

describe('profile page server loader', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('renders the profile shell without blocking on Supabase auth', async () => {
        const ProfilePage = (await import('@/app/(app)/profile/page')).default;

        const view = ProfilePage();
        render(view);

        expect(mockCreateOptionalClient).not.toHaveBeenCalled();
        expect(mockSafeGetSupabaseUser).not.toHaveBeenCalled();
        expect(profilePageClientSpy).toHaveBeenCalledWith(expect.objectContaining({
            initialProfileData: null,
            profileWarningCode: null,
            learningStats: expect.objectContaining({
                ok: false,
                error: expect.objectContaining({
                    code: 'UNAUTHORIZED',
                    status: 401,
                }),
            }),
        }));
    });
});
