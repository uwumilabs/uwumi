import React from 'react';
import { ScrollView } from 'react-native';
import type { SearchFilters } from '@/api/mediaQueries';
import { MenuChip } from '@/components/native/menu/MenuChip';
import { Segmented } from '@/components/native/segmented/Segmented';
import { HUYStack } from '@/components/ui/ui-primitives';
import type { MediaType } from '@/constants/types';
import {
  FORMAT_OPTIONS,
  hasStatusAndSort,
  SORT_OPTIONS,
  STATUS_OPTIONS,
  YEAR_OPTIONS,
} from '@/features/search/filters';

interface SearchFilterBarProps {
  mediaType: MediaType;
  filters: SearchFilters;
  onChange: (filters: SearchFilters) => void;
}

/** What it is as segments, then year, status and order as menu chips; TMDB's movies take only the type and year */
export const SearchFilterBar = ({ mediaType, filters, onChange }: SearchFilterBarProps) => (
  <HUYStack testID="search-filters" className="gap-2.5 pb-2">
    <HUYStack className="px-4">
      <Segmented
        testID="search-format"
        options={FORMAT_OPTIONS[mediaType]}
        value={filters.format}
        onChange={(format) => onChange({ ...filters, format })}
      />
    </HUYStack>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2 px-4">
      <MenuChip
        testID="search-year"
        title="Year"
        options={YEAR_OPTIONS}
        value={filters.year}
        onChange={(year) => onChange({ ...filters, year })}
      />
      {hasStatusAndSort(mediaType) && (
        <>
          <MenuChip
            testID="search-status"
            title="Status"
            options={STATUS_OPTIONS}
            value={filters.status}
            onChange={(status) => onChange({ ...filters, status })}
          />
          <MenuChip
            testID="search-sort"
            title="Sort by"
            options={SORT_OPTIONS}
            value={filters.sort}
            onChange={(sort) => onChange({ ...filters, sort })}
          />
        </>
      )}
    </ScrollView>
  </HUYStack>
);
