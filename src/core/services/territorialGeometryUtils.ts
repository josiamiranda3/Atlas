/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as Cesium from 'cesium';
import type * as GeoJSON from 'geojson';
import { GeographicBounds } from '@/types/geospatial';
import { useExplorerStore } from '@/stores/explorerStore';
import { useGeographicSelectionStore } from '@/stores/useGeographicSelectionStore';
import { useLocationStore } from '@/stores/locationStore';
import { useEventsStore } from '@/stores/eventsStore';

export interface UiViewportInsets {
  viewportWidth: number;
  viewportHeight: number;
  leftInset: number;
  rightInset: number;
  topInset: number;
  bottomInset: number;
}

export interface TerritorialFramingOptions {
  bounds: GeographicBounds;
  geometry?: GeoJSON.Geometry | null;
  viewportWidth?: number;
  viewportHeight?: number;
  isLeftPanelOpen?: boolean;
  isRightPanelOpen?: boolean;
  leftPanelWidth?: number;
  rightPanelWidth?: number;
  topInset?: number;
  bottomInset?: number;
  pitch?: number;
  fillRatio?: number;
  minAltitude?: number;
  maxAltitude?: number;
  applyPanelShift?: boolean;
}

export interface TerritorialFramingResult {
  latitude: number;
  longitude: number;
  rawCenterLatitude: number;
  rawCenterLongitude: number;
  altitude: number;
  heading: number;
  pitch: number;
  rectangle: GeographicBounds;
}

const EARTH_RADIUS_METERS = 6371000;
const CESIUM_DEFAULT_FOV_RAD = Cesium.Math.toRadians(60);

/**
 * Normalizes a longitude into [-180, 180].
 */
export function normalizeLongitude(lon: number): number {
  let out = ((lon + 180) % 360 + 360) % 360 - 180;
  if (out === -180 && lon > 0) out = 180;
  return out;
}

/**
 * Extracts all exterior coordinate rings from a GeoJSON Geometry.
 */
export function extractOuterRings(geometry?: GeoJSON.Geometry | null): number[][][] {
  if (!geometry) return [];

  if (geometry.type === 'Polygon') {
    return geometry.coordinates.length > 0 ? [geometry.coordinates[0]] : [];
  }

  if (geometry.type === 'MultiPolygon') {
    return geometry.coordinates
      .filter((poly) => poly.length > 0 && poly[0].length >= 3)
      .map((poly) => poly[0]);
  }

  if (geometry.type === 'GeometryCollection') {
    return geometry.geometries.flatMap((g) => extractOuterRings(g));
  }

  return [];
}

/**
 * Normalizes ±180 seam points and splits polyline segments across the antimeridian
 * so Cesium polylines never draw horizontal artifacts across the globe.
 */
export function splitAntimeridianPolyline(ring: number[][]): number[][][] {
  if (!ring || ring.length < 2) return [];

  // Normalize exact -180 / +180 seam points relative to neighbor
  const normalized = ring.map(([lon, lat], idx) => {
    const neighborLon = idx > 0 ? ring[idx - 1][0] : ring[idx + 1]?.[0] ?? lon;
    if (lon === -180 && neighborLon > 90) return [180, lat];
    if (lon === 180 && neighborLon < -90) return [-180, lat];
    return [lon, lat];
  });

  const segments: number[][][] = [];
  let current: number[][] = [normalized[0]];

  for (let i = 1; i < normalized.length; i++) {
    const [lon1, lat1] = normalized[i - 1];
    const [lon2, lat2] = normalized[i];
    const diff = lon2 - lon1;

    if (Math.abs(diff) > 180) {
      // Split cleanly at the ±180 meridian
      const exitLon = diff > 0 ? -179.999 : 179.999;
      const entryLon = -exitLon;
      const adjustedLon2 = diff > 0 ? lon2 - 360 : lon2 + 360;
      const denom = adjustedLon2 - lon1;
      const t = Math.abs(denom) > 1e-9 ? (exitLon - lon1) / denom : 0.5;
      const crossLat = lat1 + Math.max(0, Math.min(1, t)) * (lat2 - lat1);

      current.push([exitLon, crossLat]);
      if (current.length >= 2) segments.push(current);
      current = [[entryLon, crossLat], [lon2, lat2]];
    } else {
      current.push([lon2, lat2]);
    }
  }

  if (current.length >= 2) {
    segments.push(current);
  }

  return segments;
}

/**
 * Adjusts exact ±180 vertices in a polygon ring to match adjacent vertices,
 * preventing degenerate seam spikes in Cesium PolygonHierarchy.
 */
export function normalizePolygonRingSeam(ring: number[][]): number[][] {
  if (!ring || ring.length < 3) return ring;

  return ring.map(([lon, lat], idx) => {
    const prevLon = ring[(idx - 1 + ring.length) % ring.length][0];
    const nextLon = ring[(idx + 1) % ring.length][0];
    const refLon = Math.abs(prevLon) < 179.99 ? prevLon : nextLon;

    if (lon === -180 && refLon > 90) return [180, lat];
    if (lon === 180 && refLon < -90) return [-180, lat];
    return [lon, lat];
  });
}

/**
 * Ray-casting point-in-ring test with longitude unwrapping relative to query point.
 */
function isPointInRing(lat: number, lon: number, ring: number[][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = lon + ((((ring[i][0] - lon + 540) % 360) + 360) % 360 - 180);
    const yi = ring[i][1];
    const xj = lon + ((((ring[j][0] - lon + 540) % 360) + 360) % 360 - 180);
    const yj = ring[j][1];

    const intersect =
      yi > lat !== yj > lat &&
      lon < ((xj - xi) * (lat - yi)) / (yj - yi + (yj === yi ? 1e-12 : 0)) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Accurate Point-in-Polygon test over GeoJSON Polygon / MultiPolygon geometries (respecting holes).
 */
export function isPointInGeoJsonGeometry(
  lat: number,
  lon: number,
  geometry?: GeoJSON.Geometry | null
): boolean {
  if (!geometry) return false;

  const testPolygon = (rings: number[][][]): boolean => {
    if (!rings || rings.length === 0) return false;
    if (!isPointInRing(lat, lon, rings[0])) return false;
    for (let h = 1; h < rings.length; h++) {
      if (isPointInRing(lat, lon, rings[h])) return false;
    }
    return true;
  };

  if (geometry.type === 'Polygon') {
    return testPolygon(geometry.coordinates);
  }
  if (geometry.type === 'MultiPolygon') {
    return geometry.coordinates.some((poly) => testPolygon(poly));
  }
  if (geometry.type === 'GeometryCollection') {
    return geometry.geometries.some((g) => isPointInGeoJsonGeometry(lat, lon, g));
  }

  return false;
}

/**
 * Samples boundary coordinates along a GeographicBounds rectangle,
 * handling both regular and antimeridian-crossing (west > east) extents.
 */
export function sampleBoundsBoundaryPoints(
  bounds: GeographicBounds,
  stepsPerEdge: number = 12
): Array<[number, number]> {
  const { west, south, east, north } = bounds;
  const lonSpan = east >= west ? east - west : 360 + east - west;
  const latSpan = north - south;
  const pts: Array<[number, number]> = [];

  for (let i = 0; i <= stepsPerEdge; i++) {
    const t = i / stepsPerEdge;
    const lon = normalizeLongitude(west + t * lonSpan);
    const lat = south + t * latSpan;

    pts.push([lon, south]);
    pts.push([lon, north]);
    pts.push([west, lat]);
    pts.push([east, lat]);
  }

  return pts;
}

/**
 * Computes longitudinal span and geometric midpoint taking antimeridian crossing into account.
 */
export function getBoundsSpanAndMidpoint(bounds: GeographicBounds): {
  dLat: number;
  dLon: number;
  centerLat: number;
  centerLon: number;
  isAntimeridian: boolean;
} {
  const dLat = Math.abs(bounds.north - bounds.south);
  const isAntimeridian = bounds.east < bounds.west;
  const dLon = isAntimeridian ? 360 + bounds.east - bounds.west : bounds.east - bounds.west;
  const centerLat = (bounds.north + bounds.south) / 2;
  const centerLon = isAntimeridian
    ? normalizeLongitude(bounds.west + dLon / 2)
    : (bounds.west + bounds.east) / 2;

  return { dLat, dLon, centerLat, centerLon, isAntimeridian };
}

/**
 * Reads active UI overlay dimensions from Zustand stores and browser viewport
 * so camera framing centers territories within the unobstructed globe canvas.
 */
export function getLiveUiViewportInsets(overrides: {
  viewportWidth?: number;
  viewportHeight?: number;
  isLeftPanelOpen?: boolean;
  isRightPanelOpen?: boolean;
  leftPanelWidth?: number;
  rightPanelWidth?: number;
  topInset?: number;
  bottomInset?: number;
} = {}): UiViewportInsets {
  const viewportWidth =
    overrides.viewportWidth ?? (typeof window !== 'undefined' && window.innerWidth > 0 ? window.innerWidth : 1440);
  const viewportHeight =
    overrides.viewportHeight ?? (typeof window !== 'undefined' && window.innerHeight > 0 ? window.innerHeight : 900);

  const explorerState = useExplorerStore.getState();
  const geoState = useGeographicSelectionStore.getState();
  const locState = useLocationStore.getState();
  const eventsState = useEventsStore.getState();

  const hasRightTarget = Boolean(
    geoState.selectedContinent ||
      eventsState.selectedEvent ||
      geoState.selectedRegion ||
      geoState.selectedCity ||
      geoState.selectedCountry ||
      locState.selectedCountry ||
      geoState.selectedMarker ||
      locState.selectedLocation
  );

  const isDesktop = viewportWidth >= 768;
  const leftOpen = overrides.isLeftPanelOpen ?? !explorerState.isLeftPanelCollapsed;
  const rightOpen = overrides.isRightPanelOpen ?? hasRightTarget;

  const leftPanelWidth = overrides.leftPanelWidth ?? 440; // SideNav (64px) + gap + Module Drawer (368px)
  const rightPanelWidth = overrides.rightPanelWidth ?? 400; // ContextualPanel (384px) + right margin (16px)

  return {
    viewportWidth,
    viewportHeight,
    leftInset: isDesktop ? (leftOpen ? leftPanelWidth : 64) : 64,
    rightInset: isDesktop ? (rightOpen ? rightPanelWidth : 0) : 16,
    topInset: overrides.topInset ?? 56,
    bottomInset: overrides.bottomInset ?? 32,
  };
}

/**
 * Computes viewport-aware, curvature-accurate Cesium camera framing directly from
 * GeoJSON territorial Polygon/MultiPolygon vertices (or sampled GeographicBounds fallback).
 *
 * Uses Cesium's real PerspectiveFrustum convention (60° FOV on the major axis)
 * and shifts the camera focal target in screen-pixel space so territories appear
 * centered in the unobstructed viewport between open sidebars.
 */
export function computeFrameForTerritorialGeometry(
  options: TerritorialFramingOptions
): TerritorialFramingResult {
  const {
    bounds,
    geometry,
    pitch = -85,
    fillRatio = 0.84,
    minAltitude = 120000,
    maxAltitude = 16500000,
    applyPanelShift = true,
  } = options;

  const insets = getLiveUiViewportInsets(options);
  const { viewportWidth, viewportHeight, leftInset, rightInset, topInset, bottomInset } = insets;
  const { centerLat: rawBoundsLat, centerLon: rawBoundsLon } = getBoundsSpanAndMidpoint(bounds);

  // 1. Collect real territorial polygon coordinates (or sampled bounds perimeter)
  const rings = extractOuterRings(geometry);
  const points: Array<[number, number]> =
    rings.length > 0
      ? rings.flatMap((ring) => ring.map(([lon, lat]) => [lon, lat] as [number, number]))
      : sampleBoundsBoundaryPoints(bounds, 12);

  if (points.length === 0) {
    return {
      latitude: Number(rawBoundsLat.toFixed(4)),
      longitude: Number(rawBoundsLon.toFixed(4)),
      rawCenterLatitude: Number(rawBoundsLat.toFixed(4)),
      rawCenterLongitude: Number(rawBoundsLon.toFixed(4)),
      altitude: minAltitude,
      heading: 0,
      pitch,
      rectangle: bounds,
    };
  }

  // 2. Convert vertices to 3D WGS84 Cartesian coordinates (naturally antimeridian-continuous)
  const cartesians = points.map(([lon, lat]) => Cesium.Cartesian3.fromDegrees(lon, lat, 0));

  const avgUnit = new Cesium.Cartesian3();
  for (const c of cartesians) {
    const unit = Cesium.Cartesian3.normalize(c, new Cesium.Cartesian3());
    Cesium.Cartesian3.add(avgUnit, unit, avgUnit);
  }
  const approxDir =
    Cesium.Cartesian3.magnitudeSquared(avgUnit) > 1e-8
      ? Cesium.Cartesian3.normalize(avgUnit, new Cesium.Cartesian3())
      : Cesium.Cartesian3.normalize(
          Cesium.Cartesian3.fromDegrees(rawBoundsLon, rawBoundsLat, 0),
          new Cesium.Cartesian3()
        );

  const approxSurface = Cesium.Cartesian3.multiplyByScalar(
    approxDir,
    EARTH_RADIUS_METERS,
    new Cesium.Cartesian3()
  );

  // 3. Project vertices into local ENU tangent frame to find geometric bounding extent center
  const enuApprox = Cesium.Transforms.eastNorthUpToFixedFrame(approxSurface);
  const invApprox = Cesium.Matrix4.inverse(enuApprox, new Cesium.Matrix4());

  let minE = Infinity;
  let maxE = -Infinity;
  let minN = Infinity;
  let maxN = -Infinity;

  for (const c of cartesians) {
    const local = Cesium.Matrix4.multiplyByPoint(invApprox, c, new Cesium.Cartesian3());
    if (local.x < minE) minE = local.x;
    if (local.x > maxE) maxE = local.x;
    if (local.y < minN) minN = local.y;
    if (local.y > maxN) maxN = local.y;
  }

  const midEnu = new Cesium.Cartesian3((minE + maxE) / 2, (minN + maxN) / 2, 0);
  const midWorld = Cesium.Matrix4.multiplyByPoint(enuApprox, midEnu, new Cesium.Cartesian3());
  const midCarto = Cesium.Cartographic.fromCartesian(midWorld);

  const rawCenterLat = midCarto ? Cesium.Math.toDegrees(midCarto.latitude) : rawBoundsLat;
  const rawCenterLon = midCarto ? Cesium.Math.toDegrees(midCarto.longitude) : rawBoundsLon;

  // 4. Rebuild ENU tangent frame at true geometric extent center
  const centerSurface = Cesium.Cartesian3.fromDegrees(rawCenterLon, rawCenterLat, 0);
  const enu = Cesium.Transforms.eastNorthUpToFixedFrame(centerSurface);
  const inv = Cesium.Matrix4.inverse(enu, new Cesium.Matrix4());

  // 5. Compute Cesium PerspectiveFrustum half-tangents (60° FOV on major axis)
  const safeWidth = Math.max(320, viewportWidth);
  const safeHeight = Math.max(320, viewportHeight);
  const canvasAspect = safeWidth / safeHeight;
  const tanMajorHalf = Math.tan(CESIUM_DEFAULT_FOV_RAD / 2);

  const tanHalfFovX = canvasAspect >= 1 ? tanMajorHalf : tanMajorHalf * canvasAspect;
  const tanHalfFovY = canvasAspect >= 1 ? tanMajorHalf / canvasAspect : tanMajorHalf;

  const effWidth = Math.max(280, safeWidth - leftInset - rightInset);
  const effHeight = Math.max(260, safeHeight - topInset - bottomInset);

  const effTanX = tanHalfFovX * (effWidth / safeWidth) * fillRatio;
  const effTanY = tanHalfFovY * (effHeight / safeHeight) * fillRatio;

  // 6. Compute exact slant range covering every GeoJSON vertex with curvature & pitch tilt
  const alpha = Math.PI / 2 + Cesium.Math.toRadians(pitch); // tilt from nadir
  const sinAlpha = Math.sin(alpha);
  const cosAlpha = Math.cos(alpha);

  let requiredRange = minAltitude;
  for (const c of cartesians) {
    const p = Cesium.Matrix4.multiplyByPoint(inv, c, new Cesium.Cartesian3());
    const depthShift = p.y * sinAlpha - p.z * cosAlpha;
    const projY = p.y * cosAlpha + p.z * sinAlpha;

    const rangeForX = depthShift + Math.abs(p.x) / Math.max(0.05, effTanX);
    const rangeForY = depthShift + Math.abs(projY) / Math.max(0.05, effTanY);
    const req = Math.max(rangeForX, rangeForY);
    if (req > requiredRange) requiredRange = req;
  }

  const clampedRange = Math.max(minAltitude, Math.min(requiredRange, maxAltitude));

  // 7. Shift camera focal target in screen-space to center territory inside unobstructed viewport
  let targetLat = rawCenterLat;
  let targetLon = rawCenterLon;

  if (applyPanelShift && safeWidth > 768) {
    const shiftPxX = (leftInset - rightInset) / 2;
    const shiftPxY = (topInset - bottomInset) / 2;

    const worldPerPxX = (2 * clampedRange * tanHalfFovX) / safeWidth;
    const worldPerPxY = (2 * clampedRange * tanHalfFovY) / safeHeight;

    // Limit tangent-plane shift to avoid pushing focal target near Earth's curved horizon
    const maxTangentShift = EARTH_RADIUS_METERS * 0.35;
    const offsetEast = Math.max(
      -maxTangentShift,
      Math.min(maxTangentShift, -shiftPxX * worldPerPxX)
    );
    const offsetNorth = Math.max(
      -maxTangentShift * 0.5,
      Math.min(maxTangentShift * 0.5, shiftPxY * worldPerPxY)
    );

    const shiftedWorld = Cesium.Matrix4.multiplyByPoint(
      enu,
      new Cesium.Cartesian3(offsetEast, offsetNorth, 0),
      new Cesium.Cartesian3()
    );
    const shiftedCarto = Cesium.Cartographic.fromCartesian(shiftedWorld);
    if (shiftedCarto) {
      targetLat = Math.max(-89.9, Math.min(89.9, Cesium.Math.toDegrees(shiftedCarto.latitude)));
      targetLon = normalizeLongitude(Cesium.Math.toDegrees(shiftedCarto.longitude));
    }
  }

  return {
    latitude: Number(targetLat.toFixed(4)),
    longitude: Number(targetLon.toFixed(4)),
    rawCenterLatitude: Number(rawCenterLat.toFixed(4)),
    rawCenterLongitude: Number(rawCenterLon.toFixed(4)),
    altitude: Math.round(clampedRange),
    heading: 0,
    pitch,
    rectangle: bounds,
  };
}
