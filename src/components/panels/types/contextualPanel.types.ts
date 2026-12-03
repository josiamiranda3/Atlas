import { ContinentGeometry } from '@/data-access/geography/continentDataset';
import { AdministrativeRegion } from '@/data-access/geography/administrativeDataset';
import { NaturalEvent } from '@/types/events';
import { GeographicSearchResult } from '@/types/search';
import { CountryRecord, GeoLocation } from '@/types/geospatial';
import { MarkerItem } from '@/stores/useMarkerStore';

export type PanelAccent = 'cyan' | 'rose' | 'purple' | 'emerald';

export type ActiveContextualTarget =
  | { kind: 'continent'; data: ContinentGeometry }
  | { kind: 'event'; data: NaturalEvent }
  | { kind: 'region'; data: AdministrativeRegion }
  | { kind: 'city'; data: GeographicSearchResult }
  | { kind: 'country'; data: CountryRecord }
  | { kind: 'marker'; data: MarkerItem }
  | { kind: 'location'; data: GeoLocation };
