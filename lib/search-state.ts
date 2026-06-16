import type { Category, Language, RegionalMarket, Term } from '@/types';
import { normalizeSearchText } from '@/lib/search-normalization';

export type SearchSortOrder = 'alpha-asc' | 'alpha-desc';

export interface SearchFilterState {
    query: string;
    selectedCategory: Category | null;
    selectedMarket: RegionalMarket | null;
    sortOrder: SearchSortOrder;
    hasActiveSearch: boolean;
}

export interface SearchPaginationState {
    page: number;
    pageSize: number;
}

export interface SearchCatalogResult {
    data: Term[];
    page: number;
    pageSize: number;
    totalCount: number;
}

const VALID_CATEGORIES = new Set<Category>(['Fintech', 'Finance', 'Technology']);
const VALID_MARKETS = new Set<RegionalMarket>(['MOEX', 'BIST', 'GLOBAL']);
const VALID_LANGUAGES = new Set<Language>(['tr', 'en', 'ru']);
const VALID_SORT_ORDERS = new Set<SearchSortOrder>(['alpha-asc', 'alpha-desc']);

export const DEFAULT_SEARCH_PAGE = 1;
export const DEFAULT_SEARCH_PAGE_SIZE = 24;
export const MAX_SEARCH_PAGE_SIZE = 100;
export const DEFAULT_SEARCH_SORT_ORDER: SearchSortOrder = 'alpha-asc';

export const defaultSearchFilterState: SearchFilterState = {
    query: '',
    selectedCategory: null,
    selectedMarket: null,
    sortOrder: DEFAULT_SEARCH_SORT_ORDER,
    hasActiveSearch: false,
};

export const defaultSearchPaginationState: SearchPaginationState = {
    page: DEFAULT_SEARCH_PAGE,
    pageSize: DEFAULT_SEARCH_PAGE_SIZE,
};

export type SearchParamsReader = {
    get: (name: string) => string | null;
};

const parseCategory = (value: string | null): Category | null => (
    VALID_CATEGORIES.has(value as Category)
        ? value as Category
        : null
);

const parseMarket = (value: string | null): RegionalMarket | null => (
    VALID_MARKETS.has(value as RegionalMarket)
        ? value as RegionalMarket
        : null
);

const parseSortOrder = (value: string | null): SearchSortOrder => (
    VALID_SORT_ORDERS.has(value as SearchSortOrder)
        ? value as SearchSortOrder
        : DEFAULT_SEARCH_SORT_ORDER
);

const parseBoundedInteger = (
    value: string | null,
    fallback: number,
    options: { min: number; max: number }
): number => {
    if (!value) {
        return fallback;
    }

    const parsedValue = Number.parseInt(value, 10);
    if (!Number.isFinite(parsedValue)) {
        return fallback;
    }

    return Math.min(options.max, Math.max(options.min, parsedValue));
};

export const normalizeSearchLanguage = (language: string | null | undefined): Language => (
    VALID_LANGUAGES.has(language as Language)
        ? language as Language
        : 'ru'
);

export const parseSearchFilterState = (searchParams: SearchParamsReader): SearchFilterState => {
    const query = searchParams.get('q')?.trim() ?? '';
    const selectedCategory = parseCategory(searchParams.get('category'));
    const selectedMarket = parseMarket(searchParams.get('market'));
    const sortOrder = parseSortOrder(searchParams.get('sort'));
    const hasActiveSearch = (
        query.length > 0
        || selectedCategory !== null
        || selectedMarket !== null
    );

    return {
        query,
        selectedCategory,
        selectedMarket,
        sortOrder,
        hasActiveSearch,
    };
};

export const parseSearchPaginationState = (searchParams: SearchParamsReader): SearchPaginationState => ({
    page: parseBoundedInteger(searchParams.get('page'), DEFAULT_SEARCH_PAGE, {
        min: DEFAULT_SEARCH_PAGE,
        max: Number.MAX_SAFE_INTEGER,
    }),
    pageSize: parseBoundedInteger(searchParams.get('pageSize'), DEFAULT_SEARCH_PAGE_SIZE, {
        min: 1,
        max: MAX_SEARCH_PAGE_SIZE,
    }),
});

export const applySearchParams = (
    searchParams: URLSearchParams,
    filterState: Pick<SearchFilterState, 'query' | 'selectedCategory' | 'selectedMarket' | 'sortOrder'>
): URLSearchParams => {
    const normalizedQuery = filterState.query.trim();

    if (normalizedQuery) {
        searchParams.set('q', normalizedQuery);
    } else {
        searchParams.delete('q');
    }

    if (filterState.selectedCategory) {
        searchParams.set('category', filterState.selectedCategory);
    } else {
        searchParams.delete('category');
    }

    if (filterState.selectedMarket) {
        searchParams.set('market', filterState.selectedMarket);
    } else {
        searchParams.delete('market');
    }

    if (filterState.sortOrder !== DEFAULT_SEARCH_SORT_ORDER) {
        searchParams.set('sort', filterState.sortOrder);
    } else {
        searchParams.delete('sort');
    }

    return searchParams;
};

export const applySearchPaginationParams = (
    searchParams: URLSearchParams,
    paginationState: SearchPaginationState
): URLSearchParams => {
    if (paginationState.page > DEFAULT_SEARCH_PAGE) {
        searchParams.set('page', String(paginationState.page));
    } else {
        searchParams.delete('page');
    }

    if (paginationState.pageSize !== DEFAULT_SEARCH_PAGE_SIZE) {
        searchParams.set('pageSize', String(paginationState.pageSize));
    } else {
        searchParams.delete('pageSize');
    }

    return searchParams;
};

export const buildSearchParams = (
    filterState: Pick<SearchFilterState, 'query' | 'selectedCategory' | 'selectedMarket' | 'sortOrder'>,
    paginationState: SearchPaginationState,
    language: Language
): URLSearchParams => {
    const searchParams = applySearchParams(new URLSearchParams(), filterState);
    applySearchPaginationParams(searchParams, paginationState);
    searchParams.set('lang', language);
    return searchParams;
};

export const buildSearchRequestKey = (
    filterState: Pick<SearchFilterState, 'query' | 'selectedCategory' | 'selectedMarket' | 'sortOrder'>,
    paginationState: SearchPaginationState,
    language: Language
): string => buildSearchParams(filterState, paginationState, language).toString();

export const filterTermsForSearch = (
    terms: Term[],
    filterState: Pick<SearchFilterState, 'query' | 'selectedCategory' | 'selectedMarket'>
): Term[] => {
    const searchQuery = normalizeSearchText(filterState.query);
    let filtered = terms;

    if (filterState.selectedCategory) {
        filtered = filtered.filter((term) => term.category === filterState.selectedCategory);
    }

    if (filterState.selectedMarket) {
        filtered = filtered.filter((term) => {
            const termMarkets = term.regional_markets ?? [term.regional_market];
            return termMarkets.includes(filterState.selectedMarket!);
        });
    }

    if (!searchQuery) {
        return filtered;
    }

    return filtered.filter((term) => (
        normalizeSearchText(term.term_en).includes(searchQuery)
        || normalizeSearchText(term.term_ru).includes(searchQuery)
        || normalizeSearchText(term.term_tr).includes(searchQuery)
        || normalizeSearchText(term.definition_en).includes(searchQuery)
        || normalizeSearchText(term.definition_ru).includes(searchQuery)
        || normalizeSearchText(term.definition_tr).includes(searchQuery)
    ));
};

const getTermByLanguage = (term: Term, language: Language): string => {
    const termMap: Record<Language, string> = {
        tr: term.term_tr,
        en: term.term_en,
        ru: term.term_ru,
    };

    return termMap[language];
};

export const sortTermsForSearch = (
    terms: Term[],
    language: Language,
    sortOrder: SearchSortOrder
): Term[] => {
    const direction = sortOrder === 'alpha-desc' ? -1 : 1;

    return [...terms].sort((left, right) => (
        getTermByLanguage(left, language)
            .toLowerCase()
            .localeCompare(getTermByLanguage(right, language).toLowerCase(), language)
        * direction
    ));
};
