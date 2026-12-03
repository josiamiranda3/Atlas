export const WGS84_A = 6378137.0; // semi-major axis (meters)
export const WGS84_B = 6356752.314245; // semi-minor axis (meters)
export const WGS84_F = 1 / 298.257223563; // flattening
export const EARTH_RADIUS_METERS = 6371008.8; // mean radius

export interface LatLon {
  latitude: number;
  longitude: number;
}

/**
 * Calculates geodesic distance between two points using Great Circle formula.
 * @returns Distance in meters.
 */
export function calculateGeodesicDistance(p1: LatLon, p2: LatLon): number {
  const rad = Math.PI / 180;
  const lat1 = p1.latitude * rad;
  const lon1 = p1.longitude * rad;
  const lat2 = p2.latitude * rad;
  const lon2 = p2.longitude * rad;

  const dLat = lat2 - lat1;
  const dLon = lon2 - lon1;

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return EARTH_RADIUS_METERS * c;
}

/**
 * Calculates total path distance along an array of points.
 */
export function calculateTotalPathDistance(points: LatLon[]): number {
  if (points.length < 2) return 0;
  let total = 0;
  for (let i = 0; i < points.length - 1; i++) {
    total += calculateGeodesicDistance(points[i], points[i + 1]);
  }
  return total;
}

/**
 * Calculates area of spherical polygon on WGS84 Earth.
 * Uses spherical excess formula.
 * @returns Area in square meters.
 */
export function calculatePolygonArea(points: LatLon[]): number {
  if (points.length < 3) return 0;

  const rad = Math.PI / 180;
  let totalExcess = 0;

  for (let i = 0; i < points.length; i++) {
    const p1 = points[i];
    const p2 = points[(i + 1) % points.length];
    const p3 = points[(i + 2) % points.length];

    const lat1 = p1.latitude * rad;
    const lon1 = p1.longitude * rad;
    const lat2 = p2.latitude * rad;
    const lon2 = p2.longitude * rad;
    const lat3 = p3.latitude * rad;
    const lon3 = p3.longitude * rad;

    const angle =
      (lon2 - lon1) *
      (2 + Math.sin(lat1) + Math.sin(lat2)) / 2;
    totalExcess += angle;
  }

  const area = Math.abs(totalExcess * EARTH_RADIUS_METERS * EARTH_RADIUS_METERS / 2);
  return area;
}

/**
 * Format latitude and longitude nicely into DD°MM'SS" or decimal.
 */
export function formatCoordinates(lat: number, lon: number, style: 'decimal' | 'dms' = 'decimal'): string {
  if (style === 'decimal') {
    const latDir = lat >= 0 ? 'N' : 'S';
    const lonDir = lon >= 0 ? 'E' : 'W';
    return `${Math.abs(lat).toFixed(4)}° ${latDir}, ${Math.abs(lon).toFixed(4)}° ${lonDir}`;
  }

  const toDms = (deg: number, isLat: boolean) => {
    const absolute = Math.abs(deg);
    const d = Math.floor(absolute);
    const minutesNotTruncated = (absolute - d) * 60;
    const m = Math.floor(minutesNotTruncated);
    const s = Math.floor((minutesNotTruncated - m) * 60);
    const dir = isLat ? (deg >= 0 ? 'N' : 'S') : deg >= 0 ? 'E' : 'W';
    return `${d}° ${m}' ${s}" ${dir}`;
  };

  return `${toDms(lat, true)}, ${toDms(lon, false)}`;
}

/**
 * Format distance according to selected units.
 */
export function formatDistance(meters: number, unit: 'metric' | 'imperial' = 'metric'): string {
  if (unit === 'metric') {
    if (meters >= 1000) {
      return `${(meters / 1000).toLocaleString(undefined, { maximumFractionDigits: 2 })} km`;
    }
    return `${Math.round(meters).toLocaleString()} m`;
  } else {
    const miles = meters * 0.000621371;
    if (miles >= 0.1) {
      return `${miles.toLocaleString(undefined, { maximumFractionDigits: 2 })} mi`;
    }
    const feet = meters * 3.28084;
    return `${Math.round(feet).toLocaleString()} ft`;
  }
}

/**
 * Format area according to selected units.
 */
export function formatArea(sqMeters: number, unit: 'metric' | 'imperial' = 'metric'): string {
  if (unit === 'metric') {
    if (sqMeters >= 1_000_000) {
      const sqKm = sqMeters / 1_000_000;
      return `${sqKm.toLocaleString(undefined, { maximumFractionDigits: 2 })} km²`;
    }
    return `${Math.round(sqMeters).toLocaleString()} m²`;
  } else {
    const sqMiles = sqMeters * 3.861e-7;
    if (sqMiles >= 0.01) {
      return `${sqMiles.toLocaleString(undefined, { maximumFractionDigits: 2 })} sq mi`;
    }
    const acres = sqMeters * 0.000247105;
    return `${acres.toLocaleString(undefined, { maximumFractionDigits: 1 })} acres`;
  }
}
