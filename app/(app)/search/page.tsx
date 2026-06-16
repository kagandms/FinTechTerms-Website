import { Metadata } from 'next';
import { cookies } from 'next/headers';
import SearchClient from '@/app/search/SearchClient';
import { LANGUAGE_COOKIE_NAME } from '@/lib/language';
import {
    buildSearchRequestKey,
    normalizeSearchLanguage,
    parseSearchFilterState,
    parseSearchPaginationState,
} from '@/lib/search-state';
import { searchPublicTerms } from '@/lib/public-term-catalog';

export const metadata: Metadata = {
    title: 'Поиск терминов',
    description: 'Ищите термины по финансам, финтеху и ИТ. Быстро находите нужные понятия в многоязычном словаре.',
    robots: {
        index: false,
        follow: false,
    },
    alternates: {
        canonical: '/search',
    },
};

type RawSearchParams = Record<string, string | string[] | undefined>;

interface SearchPageProps {
    searchParams?: Promise<RawSearchParams>;
}

const appendSearchParam = (
    searchParams: URLSearchParams,
    key: string,
    value: string | string[] | undefined
): void => {
    if (Array.isArray(value)) {
        const firstValue = value[0];
        if (firstValue) {
            searchParams.set(key, firstValue);
        }
        return;
    }

    if (value) {
        searchParams.set(key, value);
    }
};

const toSearchParams = (rawSearchParams: RawSearchParams | undefined): URLSearchParams => {
    const searchParams = new URLSearchParams();

    Object.entries(rawSearchParams ?? {}).forEach(([key, value]) => {
        appendSearchParam(searchParams, key, value);
    });

    return searchParams;
};

export default async function SearchPage({ searchParams }: SearchPageProps) {
    const cookieStore = await cookies();
    const resolvedSearchParams = toSearchParams(await searchParams);
    const filterState = parseSearchFilterState(resolvedSearchParams);
    const paginationState = parseSearchPaginationState(resolvedSearchParams);
    const language = normalizeSearchLanguage(
        resolvedSearchParams.get('lang') ?? cookieStore.get(LANGUAGE_COOKIE_NAME)?.value
    );
    const initialResult = await searchPublicTerms({
        query: filterState.query,
        category: filterState.selectedCategory,
        market: filterState.selectedMarket,
        sortOrder: filterState.sortOrder,
        language,
        page: paginationState.page,
        pageSize: paginationState.pageSize,
    });
    const initialRequestKey = buildSearchRequestKey(filterState, paginationState, language);

    return (
        <SearchClient
            initialResult={initialResult}
            initialRequestKey={initialRequestKey}
        />
    );
}
