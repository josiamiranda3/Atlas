import { DataProvenance } from './geospatial';

export type LayerProviderType = 'nasa-gibs' | 'osm' | 'natural-earth' | 'bathymetry' | 'clouds';

export interface GeographicLayer {
  id: string;
  name: string;
  description: string;
  category: 'satellite' | 'basemap' | 'atmosphere' | 'ocean' | 'environmental';
  provider: LayerProviderType;
  enabled: boolean;
  opacity: number;
  wmtsLayerName?: string;
  format?: string;
  tileMatrixSet?: string;
  maxLevel?: number;
  timeSupported: boolean;
  currentTime?: string;
  available: boolean;
  attribution: string;
  source: DataProvenance;
}

export interface SatelliteObservationPreset {
  id: string;
  name: string;
  date: string;
  layerId: string;
  description: string;
  thumbnailUrl?: string;
}
