import axios from 'axios';
import { NaturalEvent } from '@/types/events';
import { resolveSafeEndpoint, sanitizeExternalHttpUrl } from '@/core/utilities/urlSanitizer';

const USGS_BASE_URL = 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary';
const USGS_ALL_DAY_ENDPOINT = resolveSafeEndpoint(
  import.meta.env.VITE_USGS_EARTHQUAKES_ENDPOINT,
  `${USGS_BASE_URL}/all_day.geojson`
);

export type UsgsFeedType = 'all_hour' | 'all_day' | 'all_week' | '4.5_month';

interface UsgsFeature {
  id: string;
  type: string;
  properties: {
    mag: number | null;
    place: string | null;
    time: number;
    updated: number;
    url: string;
    detail: string;
    felt: number | null;
    alert: string | null;
    status: string;
    tsunami: number;
    sig: number;
    type: string;
    title: string;
  };
  geometry: {
    type: string;
    coordinates: [number, number, number]; // [longitude, latitude, depthKm]
  };
}

export async function fetchUsgsEarthquakes(feedType: UsgsFeedType = 'all_day'): Promise<NaturalEvent[]> {
  const url = feedType === 'all_day' ? USGS_ALL_DAY_ENDPOINT : `${USGS_BASE_URL}/${feedType}.geojson`;

  try {
    const response = await axios.get(url, { timeout: 12000 });
    const rawFeatures = response.data?.features;
    const features: UsgsFeature[] = Array.isArray(rawFeatures) ? rawFeatures : [];

    const normalized: NaturalEvent[] = features
      .filter((f) => {
        if (!f?.geometry || !Array.isArray(f.geometry.coordinates) || f.geometry.coordinates.length < 2) {
          return false;
        }
        const lon = Number(f.geometry.coordinates[0]);
        const lat = Number(f.geometry.coordinates[1]);
        return (
          Number.isFinite(lat) &&
          Number.isFinite(lon) &&
          lat >= -90 &&
          lat <= 90 &&
          lon >= -180 &&
          lon <= 180
        );
      })
      .map((f) => {
        const lon = Number(f.geometry.coordinates[0]);
        const lat = Number(f.geometry.coordinates[1]);
        const rawDepth = Number(f.geometry.coordinates[2]);
        const depth = Number.isFinite(rawDepth) ? rawDepth : undefined;
        const rawMag = f.properties?.mag;
        const mag =
          typeof rawMag === 'number' && Number.isFinite(rawMag)
            ? Number(rawMag.toFixed(1))
            : 0;
        const rawTime = Number(f.properties?.time);
        const parsedTime = Number.isFinite(rawTime) ? new Date(rawTime) : new Date();
        const dateIso = Number.isNaN(parsedTime.getTime())
          ? new Date().toISOString()
          : parsedTime.toISOString();
        const safeUrl = sanitizeExternalHttpUrl(f.properties?.url) || 'https://earthquake.usgs.gov/';

        return {
          id: `usgs_${String(f.id || `${lat.toFixed(3)}_${lon.toFixed(3)}`)}`,
          title: f.properties?.title || `M ${mag} Earthquake - ${f.properties?.place || 'Unknown'}`,
          category: 'earthquakes',
          categoryLabel: 'Earthquake (USGS)',
          coordinates: {
            latitude: lat,
            longitude: lon,
            altitude: 0,
          },
          magnitude: mag,
          magnitudeUnit: 'Richter / Mw',
          depthKm: depth !== undefined ? Math.round(depth * 10) / 10 : undefined,
          occurredAt: dateIso,
          status: 'active',
          description: `Location: ${f.properties?.place || 'Unspecified'}. Depth: ${depth ?? 'N/A'} km. Tsunami Alert: ${f.properties?.tsunami ? 'YES' : 'NO'}. Status: ${f.properties?.status || 'reviewed'}.`,
          sourceUrl: safeUrl,
          geometryType: 'Point',
          source: {
            provider: 'USGS Earthquake Hazards Program',
            sourceUrl: safeUrl,
            retrievedAt: new Date().toISOString(),
            dataTimestamp: dateIso,
            license: 'Public Domain (USGS)',
            attribution: 'U.S. Geological Survey (USGS)',
          },
        };
      });

    return normalized;
  } catch (error) {
    console.error('USGS earthquake fetch error:', error);
    throw error;
  }
}
