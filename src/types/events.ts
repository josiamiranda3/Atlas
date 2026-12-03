import { DataProvenance } from './geospatial';

export type NaturalEventCategory = 'earthquakes' | 'wildfires' | 'severeStorms' | 'volcanoes' | 'seaLakeIce';

export interface NaturalEvent {
  id: string;
  title: string;
  category: NaturalEventCategory;
  categoryLabel: string;
  coordinates: {
    latitude: number;
    longitude: number;
    altitude?: number;
  };
  magnitude?: number;
  magnitudeUnit?: string;
  depthKm?: number;
  occurredAt: string;
  status: 'active' | 'closed' | 'historical';
  description?: string;
  sourceUrl?: string;
  geometryType: 'Point' | 'Polygon' | 'MultiPoint';
  polygonCoordinates?: number[][][]; // GeoJSON Polygon coordinate rings [ [ [lon, lat], ... ] ]
  source: DataProvenance;
}

export interface NaturalEventsFilter {
  category: NaturalEventCategory | 'all';
  minMagnitude?: number;
  timeRangeHours: number; // 24, 72, 168 (7d), 720 (30d)
  status: 'all' | 'active';
  searchQuery?: string;
}
