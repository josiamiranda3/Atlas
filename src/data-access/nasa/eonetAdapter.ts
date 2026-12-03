import axios from 'axios';
import { NaturalEvent, NaturalEventCategory } from '@/types/events';
import { resolveSafeEndpoint, sanitizeExternalHttpUrl } from '@/core/utilities/urlSanitizer';

const EONET_API_URL = resolveSafeEndpoint(
  import.meta.env.VITE_NASA_EONET_ENDPOINT,
  'https://eonet.gsfc.nasa.gov/api/v3/events'
);

interface EonetGeometry {
  magnitudeValue?: number;
  magnitudeUnit?: string;
  date: string;
  type: string;
  coordinates: number[] | number[][] | number[][][];
}

interface EonetCategory {
  id: string;
  title: string;
}

interface EonetSource {
  id: string;
  url: string;
}

interface EonetEvent {
  id: string;
  title: string;
  description?: string;
  link: string;
  categories: EonetCategory[];
  sources: EonetSource[];
  geometry: EonetGeometry[];
  closed: string | null;
}

function isValidWgs84(lat: number, lon: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lon) &&
    lat >= -90 &&
    lat <= 90 &&
    lon >= -180 &&
    lon <= 180
  );
}

function mapEonetCategory(categoryId: string): { category: NaturalEventCategory; label: string } {
  switch (categoryId) {
    case 'earthquakes':
      return { category: 'earthquakes', label: 'Earthquake (NASA EONET)' };
    case 'wildfires':
      return { category: 'wildfires', label: 'Wildfire (NASA EONET)' };
    case 'severeStorms':
      return { category: 'severeStorms', label: 'Severe Storm (NASA EONET)' };
    case 'volcanoes':
      return { category: 'volcanoes', label: 'Volcano Activity (NASA EONET)' };
    case 'seaLakeIce':
      return { category: 'seaLakeIce', label: 'Sea & Lake Ice (NASA EONET)' };
    default:
      return { category: 'severeStorms', label: 'Environmental Event (NASA EONET)' };
  }
}

function extractCoordinates(geom: EonetGeometry): { latitude: number; longitude: number; polygonCoordinates?: number[][][] } | null {
  if (!geom || !geom.coordinates) return null;

  if (geom.type === 'Point' && Array.isArray(geom.coordinates) && geom.coordinates.length >= 2) {
    const lon = Number(geom.coordinates[0]);
    const lat = Number(geom.coordinates[1]);
    if (isValidWgs84(lat, lon)) return { latitude: lat, longitude: lon };
  }

  if (geom.type === 'Polygon' && Array.isArray(geom.coordinates) && Array.isArray(geom.coordinates[0])) {
    const rawRings = geom.coordinates as number[][][];
    const sanitizedRings = rawRings
      .map((ring) =>
        Array.isArray(ring)
          ? ring
              .filter((pt) => Array.isArray(pt) && pt.length >= 2)
              .map((pt) => [Number(pt[0]), Number(pt[1])])
              .filter(([lon, lat]) => isValidWgs84(lat, lon))
          : []
      )
      .filter((ring) => ring.length >= 3);

    const outerRing = sanitizedRings[0];
    if (outerRing && outerRing.length >= 3) {
      let sumLat = 0;
      let sumLon = 0;
      for (const [lon, lat] of outerRing) {
        sumLat += lat;
        sumLon += lon;
      }
      return {
        latitude: sumLat / outerRing.length,
        longitude: sumLon / outerRing.length,
        polygonCoordinates: sanitizedRings,
      };
    }
  }

  return null;
}

export async function fetchNasaEonetEvents(status: 'open' | 'all' = 'open', limit: number = 60): Promise<NaturalEvent[]> {
  try {
    const response = await axios.get(EONET_API_URL, {
      params: {
        status,
        limit,
      },
      timeout: 12000,
    });

    const rawEvents = response.data?.events;
    const events: EonetEvent[] = Array.isArray(rawEvents) ? rawEvents : [];
    const normalized: NaturalEvent[] = [];

    for (const ev of events) {
      if (!ev || !Array.isArray(ev.geometry) || ev.geometry.length === 0) continue;

      // Get latest geometry entry
      const latestGeom = ev.geometry[ev.geometry.length - 1];
      const coords = extractCoordinates(latestGeom);
      if (!coords) continue;

      const catMeta = ev.categories && ev.categories.length > 0
        ? mapEonetCategory(ev.categories[0].id)
        : { category: 'severeStorms' as NaturalEventCategory, label: 'Natural Event' };

      const rawPrimarySource = ev.sources && ev.sources.length > 0 ? ev.sources[0].url : ev.link;
      const safePrimarySource = sanitizeExternalHttpUrl(rawPrimarySource) || 'https://eonet.gsfc.nasa.gov/';

      // Determine canonical ID: If this EONET event references a USGS earthquake, adopt the canonical USGS ID
      let canonicalId = `eonet_${ev.id || `${coords.latitude.toFixed(3)}_${coords.longitude.toFixed(3)}`}`;
      if (catMeta.category === 'earthquakes' || (ev.title || '').toLowerCase().includes('earthquake')) {
        for (const src of ev.sources || []) {
          const usgsMatch = src.url ? src.url.match(/\/eventpage\/([a-zA-Z0-9_-]+)/i) : null;
          if (usgsMatch) {
            canonicalId = `usgs_${usgsMatch[1].toLowerCase()}`;
            break;
          }
        }
      }

      const rawMag = latestGeom.magnitudeValue;
      const magnitude =
        typeof rawMag === 'number' && Number.isFinite(rawMag) ? rawMag : undefined;

      normalized.push({
        id: canonicalId,
        title: ev.title || 'Environmental Event',
        category: catMeta.category,
        categoryLabel: catMeta.label,
        coordinates: {
          latitude: coords.latitude,
          longitude: coords.longitude,
        },
        polygonCoordinates: coords.polygonCoordinates,
        magnitude,
        magnitudeUnit: latestGeom.magnitudeUnit,
        occurredAt: latestGeom.date || new Date().toISOString(),
        status: ev.closed ? 'closed' : 'active',
        description: ev.description || `Event observed via NASA Earth Observatory Natural Event Tracker (EONET). Source link: ${safePrimarySource}`,
        sourceUrl: safePrimarySource,
        geometryType: latestGeom.type === 'Polygon' ? 'Polygon' : 'Point',
        source: {
          provider: 'NASA EONET v3',
          sourceUrl: safePrimarySource,
          retrievedAt: new Date().toISOString(),
          dataTimestamp: latestGeom.date,
          license: 'NASA Open Data Policy',
          attribution: 'NASA Earth Observatory Natural Event Tracker',
        },
      });
    }

    return normalized;
  } catch (error) {
    console.error('NASA EONET fetch error:', error);
    throw error;
  }
}
