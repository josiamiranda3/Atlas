import { MeasurementPoint } from '@/types/geospatial';

export interface MeasurementGeoJsonFeature {
  type: 'Feature';
  properties: {
    type: 'area' | 'distance';
    totalAreaM2?: number;
    totalDistanceMeters?: number;
    measuredAt: string;
  };
  geometry:
    | { type: 'Polygon'; coordinates: number[][][] }
    | { type: 'LineString'; coordinates: number[][] };
}

export interface MeasurementGeoJsonCollection {
  type: 'FeatureCollection';
  features: MeasurementGeoJsonFeature[];
}

/**
 * Builds an RFC-7946 GeoJSON FeatureCollection from active measurement vertices.
 */
export function buildMeasurementGeoJson(params: {
  mode: 'distance' | 'area' | 'idle';
  activePoints: MeasurementPoint[];
  totalDistanceMeters: number;
  totalAreaM2: number;
}): MeasurementGeoJsonCollection {
  const { mode, activePoints, totalDistanceMeters, totalAreaM2 } = params;
  const features: MeasurementGeoJsonFeature[] = [];

  if (activePoints.length >= 2) {
    const coords = activePoints.map((p) => [p.longitude, p.latitude]);
    if (mode === 'area' && coords.length >= 3) {
      const closedRing = [...coords, coords[0]];
      features.push({
        type: 'Feature',
        properties: {
          type: 'area',
          totalAreaM2,
          measuredAt: new Date().toISOString(),
        },
        geometry: {
          type: 'Polygon',
          coordinates: [closedRing],
        },
      });
    } else {
      features.push({
        type: 'Feature',
        properties: {
          type: 'distance',
          totalDistanceMeters,
          measuredAt: new Date().toISOString(),
        },
        geometry: {
          type: 'LineString',
          coordinates: coords,
        },
      });
    }
  }

  return {
    type: 'FeatureCollection',
    features,
  };
}

/**
 * Triggers browser download of a GeoJSON FeatureCollection payload.
 */
export function downloadMeasurementGeoJson(geoJson: MeasurementGeoJsonCollection): void {
  const blob = new Blob([JSON.stringify(geoJson, null, 2)], { type: 'application/geo+json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `atlas_earth_measurements_${Date.now()}.geojson`;
  a.click();
  URL.revokeObjectURL(url);
}
