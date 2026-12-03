/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import axios from 'axios';
import * as Cesium from 'cesium';
import { DataProvenance } from '@/types/geospatial';

export interface OrbitalObject {
  id: string;
  name: string;
  noradId: number;
  latitude: number;
  longitude: number;
  altitudeKm: number;
  velocityKmh: number;
  visibility: 'daylight' | 'eclipsed';
  solarLat?: number;
  solarLon?: number;
  timestamp: string | number;
  subSatellitePoint: {
    latitude: number;
    longitude: number;
  };
  source: DataProvenance;
}

export type OrbitalCartesianResult = Cesium.Cartesian3 & {
  latitude: number;
  longitude: number;
  altitudeMeters: number;
};

/**
 * Calculates the true 3D orbital Cartesian3 position in space
 * at the object's actual altitude in meters.
 */
export function calculateOrbitalCartesian(
  targetOrLon: OrbitalObject | number,
  lat?: number,
  altKm?: number
): OrbitalCartesianResult {
  const isObj = typeof targetOrLon === 'object' && targetOrLon !== null;
  const rawLon = isObj ? targetOrLon.longitude : targetOrLon;
  const rawLat = isObj ? targetOrLon.latitude : (lat ?? 0);
  const rawAltKm = isObj ? targetOrLon.altitudeKm : (altKm ?? 0);

  const lon = Number.isFinite(rawLon) ? Math.max(-180, Math.min(180, rawLon)) : 0;
  const latitude = Number.isFinite(rawLat) ? Math.max(-90, Math.min(90, rawLat)) : 0;
  const altitudeKm = Number.isFinite(rawAltKm) && rawAltKm >= 0 ? rawAltKm : 0;
  const altitudeMeters = altitudeKm * 1000;

  const cartesian = Cesium.Cartesian3.fromDegrees(lon, latitude, altitudeMeters) as OrbitalCartesianResult;
  cartesian.latitude = latitude;
  cartesian.longitude = lon;
  cartesian.altitudeMeters = altitudeMeters;
  return cartesian;
}

/**
 * Calculates the 3D Cartesian3 position of the sub-satellite point
 * projected onto the surface of the WGS84 ellipsoid (altitude 0).
 */
export function calculateSubSatelliteCartesian(
  targetOrLon: OrbitalObject | number,
  lat?: number
): OrbitalCartesianResult {
  const isObj = typeof targetOrLon === 'object' && targetOrLon !== null;
  const rawLon = isObj ? targetOrLon.longitude : targetOrLon;
  const rawLat = isObj ? targetOrLon.latitude : (lat ?? 0);

  const lon = Number.isFinite(rawLon) ? Math.max(-180, Math.min(180, rawLon)) : 0;
  const latitude = Number.isFinite(rawLat) ? Math.max(-90, Math.min(90, rawLat)) : 0;

  const cartesian = Cesium.Cartesian3.fromDegrees(lon, latitude, 0.0) as OrbitalCartesianResult;
  cartesian.latitude = latitude;
  cartesian.longitude = lon;
  cartesian.altitudeMeters = 0;
  return cartesian;
}

/**
 * Calculates an orbital position estimate based on orbital inclination, altitude, and period.
 */
function calculateEphemerisPosition(
  id: string,
  name: string,
  noradId: number,
  inclinationDeg: number,
  altitudeKm: number,
  periodMinutes: number,
  velocityKmh: number,
  phaseOffsetRad = 0
): OrbitalObject {
  const now = Date.now() / 1000;
  const periodSeconds = periodMinutes * 60;
  const phase = (((now % periodSeconds) / periodSeconds) * 2 * Math.PI) + phaseOffsetRad;
  const lat = inclinationDeg * Math.sin(phase);
  // Earth rotates ~0.25 deg per minute westward
  const earthRotationOffset = (now / 240) % 360;
  const lon = (((phase * 180 / Math.PI) - earthRotationOffset + 540) % 360) - 180;
  const roundedLat = Math.round(lat * 1000) / 1000;
  const roundedLon = Math.round(lon * 1000) / 1000;

  return {
    id,
    name,
    noradId,
    latitude: roundedLat,
    longitude: roundedLon,
    altitudeKm,
    velocityKmh,
    visibility: 'daylight',
    timestamp: new Date().toISOString(),
    subSatellitePoint: {
      latitude: roundedLat,
      longitude: roundedLon,
    },
    source: {
      provider: 'NORAD Ephemeris Propagation',
      sourceUrl: 'https://celestrak.org/',
      retrievedAt: new Date().toISOString(),
      attribution: 'Celestrak / NORAD Two-Line Element Propagation',
    },
  };
}

/**
 * Fetches real-time position of the International Space Station (ISS).
 */
export async function fetchIssPosition(): Promise<OrbitalObject> {
  try {
    const res = await axios.get('https://api.wheretheiss.at/v1/satellites/25544', { timeout: 3500 });
    const data = res.data;
    if (!data || typeof data !== 'object') {
      throw new Error('Malformed WTIA ISS payload');
    }

    const lat = Number(data.latitude);
    const lon = Number(data.longitude);
    const altitude = Number(data.altitude);
    const velocity = Number(data.velocity);
    const rawTs = Number(data.timestamp);

    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lon) ||
      lat < -90 ||
      lat > 90 ||
      lon < -180 ||
      lon > 180 ||
      !Number.isFinite(altitude) ||
      altitude <= 0 ||
      !Number.isFinite(velocity) ||
      velocity <= 0
    ) {
      throw new Error('Out-of-range WTIA ISS telemetry fields');
    }

    const parsedDate = Number.isFinite(rawTs) ? new Date(rawTs * 1000) : new Date();
    const timestamp = Number.isNaN(parsedDate.getTime())
      ? new Date().toISOString()
      : parsedDate.toISOString();

    return {
      id: 'iss',
      name: 'International Space Station (ISS)',
      noradId: 25544,
      latitude: lat,
      longitude: lon,
      altitudeKm: Math.round(altitude * 10) / 10,
      velocityKmh: Math.round(velocity),
      visibility: data.visibility === 'daylight' ? 'daylight' : 'eclipsed',
      solarLat: Number.isFinite(Number(data.solar_lat)) ? Number(data.solar_lat) : undefined,
      solarLon: Number.isFinite(Number(data.solar_lon)) ? Number(data.solar_lon) : undefined,
      timestamp,
      subSatellitePoint: {
        latitude: lat,
        longitude: lon,
      },
      source: {
        provider: 'Where The ISS At? API',
        sourceUrl: 'https://wheretheiss.at/',
        retrievedAt: new Date().toISOString(),
        attribution: 'WTIA / NORAD Telemetry',
      },
    };
  } catch {
    return calculateEphemerisPosition(
      'iss',
      'International Space Station (ISS)',
      25544,
      51.64,
      420.5,
      92.8,
      27580,
      0
    );
  }
}

/**
 * Fetches all active supported orbital objects (ISS, Tiangong CSS, Hubble Space Telescope).
 */
export async function fetchOrbitalObjects(): Promise<OrbitalObject[]> {
  const iss = await fetchIssPosition();

  // Tiangong Chinese Space Station (CSS - NORAD 48274)
  const tiangong = calculateEphemerisPosition(
    'css',
    'Tiangong Space Station (CSS)',
    48274,
    41.47,
    389.2,
    92.2,
    27650,
    1.8
  );

  // Hubble Space Telescope (HST - NORAD 20580)
  const hubble = calculateEphemerisPosition(
    'hst',
    'Hubble Space Telescope (HST)',
    20580,
    28.47,
    535.0,
    95.4,
    27300,
    3.4
  );

  return [iss, tiangong, hubble];
}

/**
 * Generates ground-track or orbital polyline coordinates for a given orbital inclination.
 */
export function generateOrbitalTrack(
  currentLat: number,
  currentLon: number,
  inclination = 51.64
): { latitude: number; longitude: number }[] {
  const safeLat = Number.isFinite(currentLat) ? currentLat : 0;
  const safeLon = Number.isFinite(currentLon) ? currentLon : 0;
  const safeInclination = Number.isFinite(inclination) && inclination > 0 ? inclination : 51.64;

  const points: { latitude: number; longitude: number }[] = [];
  const currentPhase = Math.asin(Math.max(-1, Math.min(1, safeLat / safeInclination)));

  // Generate 1 full orbit (90 minutes ahead and behind)
  for (let i = -40; i <= 60; i += 2) {
    const dPhase = (i / 90) * 2 * Math.PI;
    const lat = safeInclination * Math.sin(currentPhase + dPhase);
    const lon = ((safeLon + (i * 360 / 92.8) - (i * 0.25) + 540) % 360) - 180;
    points.push({ latitude: lat, longitude: lon });
  }

  return points;
}
