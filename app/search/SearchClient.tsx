'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useLanguage } from '@/contexts/LanguageContext';
import SearchBar from '@/components/SearchBar';
import SmartCard from '@/components/SmartCard';
import DataStateCard from '@/components/DataStateCard';
import type { RegionalMarket } from '@/types';
import { Search as SearchIcon, Loader2, RefreshCw } from 'lucide-react';
import {
    DEFAULT_SEARCH_PAGE,
    applySearchPaginationParams,
    applySearchParams,
    buildSearchParams,
    buildSearchRequestKey,
    defaultSearchPaginationState,
    parseSearchFilterState,
    parseSearchPaginationState,
    type SearchCatalogResult,
    type SearchFilterState,
} from '@/lib/search-state';

interface SearchPageProps {
    initialResult?: SearchCatalogResult;
    initialRequestKey?: string;
}

interface SearchRouteResponse extends SearchCatalogResult {
    requestKey: string;
}

type SearchResultState =
    | { status: 'loading'; result: SearchCatalogResult; message: null }
    | { status: 'ready'; result: SearchCatalogResult; message: null }
    | { status: 'error'; result: SearchCatalogResult; message: string };

type RemoteSearchResultState =
    | { loadKey: string; status: 'ready'; result: SearchCatalogResult; message: null }
    | { loadKey: string; status: 'error'; result: SearchCatalogResult; message: string };

const EMPTY_SEARCH_RESULT: SearchCatalogResult = {
    data: [],
    page: defaultSearchPaginationState.page,
    pageSize: defaultSearchPaginationState.pageSize,
    totalCount: 0,
};

const buildLoadKey = (requestKey: string, retryVersion: number): string => (
    `${requestKey}|retry=${retryVersion}`
);

const buildHref = (pathname: string, searchParams: URLSearchParams): string => {
    const nextQueryString = searchParams.toString();
    return nextQueryString ? `${pathname}?${nextQueryString}` : pathname;
};

const fetchSearchResult = async (searchParams: URLSearchParams): Promise<SearchRouteResponse> => {
    const response = await fetch(`/api/terms/search?${searchParams.toString()}`, {
        method: 'GET',
        credentials: 'same-origin',
        cache: 'force-cache',
    });

    if (!response.ok) {
        throw new Error('Search request failed.');
    }

    return await response.json() as SearchRouteResponse;
};

const getPaginationBounds = (result: SearchCatalogResult): {
    end: number;
    lastPage: number;
    start: number;
} => {
    const lastPage = Math.max(1, Math.ceil(result.totalCount / result.pageSize));
    const start = result.totalCount === 0 ? 0 : ((result.page - 1) * result.pageSize) + 1;
    const end = Math.min(result.page * result.pageSize, result.totalCount);

    return { end, lastPage, start };
};

export default function SearchPage({
    initialResult = EMPTY_SEARCH_RESULT,
    initialRequestKey = '',
}: SearchPageProps): React.ReactElement {
    const { language, t } = useLanguage();
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const filterState = useMemo(
        () => parseSearchFilterState(searchParams),
        [searchParams]
    );
    const paginationState = useMemo(
        () => parseSearchPaginationState(searchParams),
        [searchParams]
    );
    const apiSearchParams = useMemo(
        () => buildSearchParams(filterState, paginationState, language),
        [filterState, language, paginationState]
    );
    const requestKey = useMemo(
        () => buildSearchRequestKey(filterState, paginationState, language),
        [filterState, language, paginationState]
    );
    const [retryVersion, setRetryVersion] = useState(0);
    const activeLoadKey = useMemo(
        () => buildLoadKey(requestKey, retryVersion),
        [requestKey, retryVersion]
    );
    const [remoteResultState, setRemoteResultState] = useState<RemoteSearchResultState>({
        loadKey: buildLoadKey(initialRequestKey, 0),
        status: 'ready',
        result: initialResult,
        message: null,
    });
    const resultState = useMemo<SearchResultState>(() => {
        if (requestKey === initialRequestKey) {
            return {
                status: 'ready',
                result: initialResult,
                message: null,
            };
        }

        if (remoteResultState.loadKey === activeLoadKey) {
            return remoteResultState;
        }

        return {
            status: 'loading',
            result: remoteResultState.result,
            message: null,
        };
    }, [activeLoadKey, initialRequestKey, initialResult, remoteResultState, requestKey]);

    useEffect(() => {
        if (requestKey === initialRequestKey) {
            return undefined;
        }

        let isActive = true;

        fetchSearchResult(apiSearchParams)
            .then((result) => {
                if (!isActive) return;
                setRemoteResultState({
                    loadKey: activeLoadKey,
                    status: 'ready',
                    result,
                    message: null,
                });
            })
            .catch((error: unknown) => {
                if (!isActive) return;
                setRemoteResultState((currentState) => ({
                    loadKey: activeLoadKey,
                    status: 'error',
                    result: currentState.result,
                    message: error instanceof Error ? error.message : 'Search request failed.',
                }));
            });

        return () => {
            isActive = false;
        };
    }, [activeLoadKey, apiSearchParams, initialRequestKey, requestKey]);

    const navigateWithState = useCallback((
        updates: Partial<Pick<SearchFilterState, 'query' | 'selectedCategory' | 'selectedMarket' | 'sortOrder'>>,
        mode: 'push' | 'replace' = 'replace'
    ) => {
        const nextSearchParams = new URLSearchParams(searchParams.toString());
        const nextState = {
            ...filterState,
            ...updates,
        };

        applySearchParams(nextSearchParams, nextState);
        applySearchPaginationParams(nextSearchParams, {
            ...paginationState,
            page: DEFAULT_SEARCH_PAGE,
        });

        const nextHref = buildHref(pathname, nextSearchParams);
        const currentHref = buildHref(pathname, new URLSearchParams(searchParams.toString()));

        if (nextHref === currentHref) {
            return;
        }

        if (mode === 'push') {
            router.push(nextHref, { scroll: false });
            return;
        }

        router.replace(nextHref, { scroll: false });
    }, [filterState, paginationState, pathname, router, searchParams]);

    const navigateToPage = useCallback((page: number) => {
        const nextSearchParams = new URLSearchParams(searchParams.toString());
        applySearchParams(nextSearchParams, filterState);
        applySearchPaginationParams(nextSearchParams, {
            ...paginationState,
            page,
        });
        router.push(buildHref(pathname, nextSearchParams), { scroll: false });
    }, [filterState, paginationState, pathname, router, searchParams]);

    const handleQueryChange = useCallback((query: string) => {
        navigateWithState({ query }, 'replace');
    }, [navigateWithState]);

    const handleClear = useCallback(() => {
        if (!searchParams.toString()) {
            return;
        }

        router.push(pathname, { scroll: false });
    }, [pathname, router, searchParams]);

    const handleCategoryChange = useCallback((selectedCategory: SearchFilterState['selectedCategory']) => {
        navigateWithState({ selectedCategory }, 'push');
    }, [navigateWithState]);

    const handleMarketChange = useCallback((selectedMarket: SearchFilterState['selectedMarket']) => {
        navigateWithState({ selectedMarket }, 'push');
    }, [navigateWithState]);

    const handleSortChange = useCallback((sortOrder: SearchFilterState['sortOrder']) => {
        navigateWithState({ sortOrder }, 'push');
    }, [navigateWithState]);

    const currentResult = resultState.result;
    const currentTerms = currentResult.data;
    const paginationBounds = getPaginationBounds(currentResult);
    const hasBlockingError = resultState.status === 'error' && currentTerms.length === 0;
    const shouldShowDegradedNotice = resultState.status === 'error' && currentTerms.length > 0;
    const showNoResults = filterState.hasActiveSearch && currentResult.totalCount === 0;
    const showCatalogEmptyState = !filterState.hasActiveSearch && currentResult.totalCount === 0;
    const showMarketEmptyState = showNoResults && filterState.selectedMarket !== null;
    const activeMarketLabel = filterState.selectedMarket
        ? t(`search.markets.${filterState.selectedMarket as RegionalMarket}`)
        : null;
    const isRouteLoading = resultState.status === 'loading' && currentTerms.length === 0;
    const canGoBackward = currentResult.page > DEFAULT_SEARCH_PAGE;
    const canGoForward = currentResult.page < paginationBounds.lastPage;

    return (
        <div className="page-content px-4 py-6">
            <header className="mb-6">
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-1">
                    {t('search.title')}
                </h1>
                <p className="text-sm text-gray-500 dark:text-gray-300">
                    {t('search.description')}
                </p>
            </header>

            {isRouteLoading ? (
                <DataStateCard
                    title={t('search.loadingTitle')}
                    description={t('search.loadingDescription')}
                    icon={<Loader2 className="w-10 h-10 animate-spin text-primary-500" />}
                />
            ) : hasBlockingError ? (
                <DataStateCard
                    tone="error"
                    title={t('search.errorTitle')}
                    description={t('search.errorDescription')}
                    action={(
                        <button
                            onClick={() => setRetryVersion((version) => version + 1)}
                            className="inline-flex items-center gap-2 rounded-xl bg-primary-500 px-5 py-3 font-semibold text-white transition-colors hover:bg-primary-600"
                        >
                            <RefreshCw className="w-4 h-4" />
                            {t('search.retry')}
                        </button>
                    )}
                />
            ) : (
                <>
                    <div className="mb-6">
                        <SearchBar
                            filterState={filterState}
                            onQueryChange={handleQueryChange}
                            onCategoryChange={handleCategoryChange}
                            onMarketChange={handleMarketChange}
                            onSortChange={handleSortChange}
                            onClear={handleClear}
                        />
                    </div>

                    {shouldShowDegradedNotice ? (
                        <div className="mb-6">
                            <DataStateCard
                                tone="warning"
                                title={t('search.degradedTitle')}
                                description={t('search.degradedDescription')}
                                action={(
                                    <button
                                        onClick={() => setRetryVersion((version) => version + 1)}
                                        className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-3 font-semibold text-white transition-colors hover:bg-amber-600"
                                    >
                                        <RefreshCw className="w-4 h-4" />
                                        {t('search.retry')}
                                    </button>
                                )}
                            />
                        </div>
                    ) : null}

                    {!showCatalogEmptyState ? (
                        <div className="mb-4 flex flex-wrap items-center gap-3 text-sm text-gray-500 dark:text-gray-300">
                            <p>
                                <span className="font-semibold text-primary-500 dark:text-primary-300">
                                    {currentResult.totalCount}
                                </span> {t('search.results')}
                            </p>
                            {currentResult.totalCount > 0 ? (
                                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                                    {paginationBounds.start}-{paginationBounds.end}
                                </span>
                            ) : null}
                            {resultState.status === 'loading' ? (
                                <span className="inline-flex items-center gap-1 text-xs font-medium text-primary-500 dark:text-primary-300">
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    {t('search.loadingTitle')}
                                </span>
                            ) : null}
                            {activeMarketLabel ? (
                                <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                                    {activeMarketLabel}
                                </span>
                            ) : null}
                        </div>
                    ) : null}

                    {currentTerms.length > 0 ? (
                        <>
                            <div className="space-y-4">
                                {currentTerms.map((term) => (
                                    <SmartCard key={term.id} term={term} />
                                ))}
                            </div>

                            <div className="mt-6 flex items-center justify-between gap-3">
                                <button
                                    type="button"
                                    disabled={!canGoBackward}
                                    onClick={() => navigateToPage(currentResult.page - 1)}
                                    className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition-colors enabled:hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:enabled:hover:bg-slate-800"
                                >
                                    {t('search.previousPage')}
                                </button>
                                <span className="text-sm font-medium text-slate-500 dark:text-slate-300">
                                    {currentResult.page} / {paginationBounds.lastPage}
                                </span>
                                <button
                                    type="button"
                                    disabled={!canGoForward}
                                    onClick={() => navigateToPage(currentResult.page + 1)}
                                    className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition-colors enabled:hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:enabled:hover:bg-slate-800"
                                >
                                    {t('search.nextPage')}
                                </button>
                            </div>
                        </>
                    ) : showNoResults ? (
                        <div className="flex flex-col items-center justify-center py-16 text-center">
                            <div className="p-4 bg-gray-100 dark:bg-gray-800 rounded-full mb-4">
                                <SearchIcon className="w-8 h-8 text-gray-400 dark:text-gray-300" />
                            </div>
                            <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
                                {showMarketEmptyState ? t('search.filteredMarketTitle') : t('search.noResultsTitle')}
                            </p>
                            <p className="mt-2 max-w-md text-sm text-gray-500 dark:text-gray-300">
                                {showMarketEmptyState ? t('search.filteredMarketDescription') : t('search.noResultsDescription')}
                            </p>
                        </div>
                    ) : (
                        <DataStateCard
                            title={t('search.emptyTitle')}
                            description={t('search.emptyDescription')}
                        />
                    )}
                </>
            )}
        </div>
    );
}
