export type { CountrySearchResult, UnifiedSearchResults } from './unified-search/types/searchInternal.types';

export {
  countryRecordToGeoLocation,
  countryToSearchResult,
  adminRegionToSearchResult,
} from './unified-search/processors/resultMappers';

export { parseCompositeQuery } from './unified-search/utils/queryParser';

export { searchCountries } from './unified-search/sources/countrySearchSource';
export { searchAdministrativeDivisions } from './unified-search/sources/administrativeSearchSource';
export { searchCities, searchCitiesAndLocalities } from './unified-search/sources/cityGeocodingSource';
export { searchCoordinates } from './unified-search/sources/coordinateSearchSource';
export { searchGeographicFeatures } from './unified-search/sources/featureSearchSource';

export { searchAllGeographic, searchGeographic } from './unified-search/unifiedSearchService';
