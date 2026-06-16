import {
    createRequestId,
    handleRouteError,
    successResponse,
} from '@/lib/api-response';
import {
    buildSearchRequestKey,
    normalizeSearchLanguage,
    parseSearchFilterState,
    parseSearchPaginationState,
} from '@/lib/search-state';
import { searchPublicTerms } from '@/lib/public-term-catalog';
import { logger } from '@/lib/logger';

const SEARCH_ROUTE_HEADERS = {
    'Cache-Control': 'public, max-age=60, stale-while-revalidate=300',
};

const MAX_SEARCH_QUERY_LENGTH = 120;

const trimQueryLength = (searchParams: URLSearchParams): URLSearchParams => {
    const nextSearchParams = new URLSearchParams(searchParams);
    const rawQuery = nextSearchParams.get('q');

    if (rawQuery && rawQuery.length > MAX_SEARCH_QUERY_LENGTH) {
        nextSearchParams.set('q', rawQuery.slice(0, MAX_SEARCH_QUERY_LENGTH));
    }

    return nextSearchParams;
};

export async function GET(request: Request) {
    const requestId = createRequestId(request);
    const requestUrl = new URL(request.url);
    const searchParams = trimQueryLength(requestUrl.searchParams);
    const filterState = parseSearchFilterState(searchParams);
    const paginationState = parseSearchPaginationState(searchParams);
    const language = normalizeSearchLanguage(searchParams.get('lang'));

    try {
        const result = await searchPublicTerms({
            query: filterState.query,
            category: filterState.selectedCategory,
            market: filterState.selectedMarket,
            sortOrder: filterState.sortOrder,
            language,
            page: paginationState.page,
            pageSize: paginationState.pageSize,
        });

        return successResponse({
            ...result,
            requestKey: buildSearchRequestKey(filterState, paginationState, language),
        }, requestId, {
            headers: SEARCH_ROUTE_HEADERS,
        });
    } catch (error) {
        logger.error('TERMS_SEARCH_ROUTE_FAILED', {
            requestId,
            route: '/api/terms/search',
            error: error instanceof Error ? error : undefined,
            retryable: true,
        });

        return handleRouteError(error, {
            requestId,
            code: 'TERMS_SEARCH_FAILED',
            message: 'Unable to search terms.',
            timeoutCode: 'TERMS_SEARCH_TIMEOUT',
            timeoutMessage: 'Term search request timed out.',
            logLabel: 'TERMS_SEARCH_ROUTE_FAILED',
            headers: SEARCH_ROUTE_HEADERS,
        });
    }
}
