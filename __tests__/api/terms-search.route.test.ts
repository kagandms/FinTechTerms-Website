/**
 * @jest-environment node
 */

import type { SearchCatalogResult } from '@/lib/search-state';

interface TermsSearchResponse extends SearchCatalogResult {
    requestKey: string;
}

const readTermsSearchResponse = async (response: Response): Promise<TermsSearchResponse> => (
    await response.json() as TermsSearchResponse
);

describe('terms search route', () => {
    it('returns a bounded first page instead of the full catalog', async () => {
        const { GET } = await import('@/app/api/terms/search/route');
        const response = await GET(new Request('http://localhost:3000/api/terms/search?pageSize=24&lang=en'));
        const body = await readTermsSearchResponse(response);

        expect(response.status).toBe(200);
        expect(response.headers.get('cache-control')).toContain('public');
        expect(body.data).toHaveLength(24);
        expect(body.totalCount).toBeGreaterThan(body.data.length);
        expect(body.page).toBe(1);
        expect(body.pageSize).toBe(24);
    });

    it('applies query and market filters before pagination', async () => {
        const { GET } = await import('@/app/api/terms/search/route');
        const response = await GET(new Request('http://localhost:3000/api/terms/search?q=token&market=GLOBAL&pageSize=5&lang=en'));
        const body = await readTermsSearchResponse(response);

        expect(response.status).toBe(200);
        expect(body.data.length).toBeLessThanOrEqual(5);
        expect(body.data.length).toBeGreaterThan(0);
        expect(body.data.every((term) => (
            (term.regional_markets ?? [term.regional_market]).includes('GLOBAL')
        ))).toBe(true);
        expect(body.requestKey).toContain('q=token');
        expect(body.requestKey).toContain('market=GLOBAL');
    });
});
