export type {
  CountrySearchResult,
  UnifiedSearchResults,
  CitySearchOptions,
} from './types/searchInternal.types';

export {
  countryRecordToGeoLocation,
  countryToSearchResult,
  adminRegionToSearchResult,
  coordinateLocationToSearchResult,
  featureLocationToSearchResult,
  citySearchResultToGeoLocation,
} from './processors/resultMappers';

export { parseCompositeQuery, findCountryByAnyToken } from './utils/queryParser';

export { searchCountries } from './sources/countrySearchSource';
export { searchAdministrativeDivisions } from './sources/administrativeSearchSource';
export { searchCities, searchCitiesAndLocalities } from './sources/cityGeocodingSource';
export { searchCoordinates } from './sources/coordinateSearchSource';
export { searchGeographicFeatures } from './sources/featureSearchSource';

export {
  deduplicateSearchResultsById,
  rankUnifiedGeographicResults,
  rankLegacyUnifiedResults,
} from './ranking/searchRanking';

export { searchAllGeographic, searchGeographic } from './unifiedSearchService';
