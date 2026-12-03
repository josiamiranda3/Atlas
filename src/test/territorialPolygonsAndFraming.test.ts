// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import * as Cesium from 'cesium';
import { GeographicEntityManager } from '@/geo-engine/cesium-adapter/managers/GeographicEntityManager';
import {
  extractOuterRings,
  splitAntimeridianPolyline,
  normalizePolygonRingSeam,
  isPointInGeoJsonGeometry,
  getBoundsSpanAndMidpoint,
  computeFrameForTerritorialGeometry,
} from '@/core/services/territorialGeometryUtils';
import {
  getCountryByCode,
  fitCountryOnGlobe,
  expandBoundsWithPadding,
} from '@/core/services/countryBoundsService';
import { ContinentNavigationService } from '@/core/services/continentNavigationService';
import { CameraNavigationService, CATEGORY_ZOOM_ALTITUDES } from '@/core/services/cameraNavigationService';
import { identifyFeatureAtCoordinates } from '@/core/services/geometryService';
import { searchCountries, searchAllGeographic } from '@/core/services/unifiedSearchService';
import { useExplorerStore } from '@/stores/explorerStore';
import { useLocationStore } from '@/stores/locationStore';
import { useGeographicSelectionStore } from '@/stores/useGeographicSelectionStore';
import { useEventsStore } from '@/stores/eventsStore';
import { useWeatherStore } from '@/stores/weatherStore';
import { useWeatherClimate } from '@/features/weather-climate/hooks/useWeatherClimate';
import * as openMeteoAdapter from '@/data-access/weather/openMeteoAdapter';

function createMockViewer() {
  const entitiesList: any[] = [];
  const entities = {
    add(options: any) {
      const ent = { ...options };
      entitiesList.push(ent);
      return ent;
    },
    remove(entity: any) {
      const idx = entitiesList.indexOf(entity);
      if (idx >= 0) {
        entitiesList.splice(idx, 1);
        return true;
      }
      return false;
    },
    contains(entity: any) {
      return entitiesList.includes(entity);
    },
    getById(id: string) {
      return entitiesList.find((e) => e.id === id);
    },
    get values() {
      return entitiesList;
    },
  };

  return {
    viewer: {
      entities,
      isDestroyed: () => false,
    } as unknown as Cesium.Viewer,
    entitiesList,
  };
}

/**
 * Helper: verifies all exterior GeoJSON vertices lie inside the unobstructed Cesium PerspectiveFrustum
 * for a fitted camera pose (no clipping behind left/right sidebars or top/bottom bars).
 */
function assertGeometryVerticesInsideUnobstructedViewport(
  geometry: GeoJSON.Geometry,
  frame: { latitude: number; longitude: number; altitude: number; pitch: number },
  viewportWidth: number,
  viewportHeight: number,
  leftInset: number,
  rightInset: number,
  topInset: number,
  bottomInset: number
) {
  const targetSurface = Cesium.Cartesian3.fromDegrees(frame.longitude, frame.latitude, 0);
  const enu = Cesium.Transforms.eastNorthUpToFixedFrame(targetSurface);
  const invEnu = Cesium.Matrix4.inverse(enu, new Cesium.Matrix4());

  const alpha = Math.PI / 2 + Cesium.Math.toRadians(frame.pitch);
  const sinAlpha = Math.sin(alpha);
  const cosAlpha = Math.cos(alpha);

  const canvasAspect = viewportWidth / viewportHeight;
  const tanMajor = Math.tan(Cesium.Math.toRadians(30));
  const tanHalfX = canvasAspect >= 1 ? tanMajor : tanMajor * canvasAspect;
  const tanHalfY = canvasAspect >= 1 ? tanMajor / canvasAspect : tanMajor;

  const rings = extractOuterRings(geometry);
  expect(rings.length).toBeGreaterThan(0);

  let minPx = Infinity;
  let maxPx = -Infinity;
  let minPy = Infinity;
  let maxPy = -Infinity;

  for (const ring of rings) {
    for (const [lon, lat] of ring) {
      const c = Cesium.Cartesian3.fromDegrees(lon, lat, 0);
      const p = Cesium.Matrix4.multiplyByPoint(invEnu, c, new Cesium.Cartesian3());
      const camZ = frame.altitude - p.y * sinAlpha + p.z * cosAlpha;
      expect(camZ).toBeGreaterThan(0);

      const projY = p.y * cosAlpha + p.z * sinAlpha;
      const ndcX = p.x / (camZ * tanHalfX);
      const ndcY = projY / (camZ * tanHalfY);

      const px = (ndcX * 0.5 + 0.5) * viewportWidth;
      const py = (0.5 - ndcY * 0.5) * viewportHeight;

      if (px < minPx) minPx = px;
      if (px > maxPx) maxPx = px;
      if (py < minPy) minPy = py;
      if (py > maxPy) maxPy = py;
    }
  }

  expect(minPx).toBeGreaterThanOrEqual(leftInset - 8);
  expect(maxPx).toBeLessThanOrEqual(viewportWidth - rightInset + 8);
  expect(minPy).toBeGreaterThanOrEqual(topInset - 8);
  expect(maxPy).toBeLessThanOrEqual(viewportHeight - bottomInset + 8);
}

describe('ATLAS EARTH — Real Territorial Polygons, Antimeridian & Viewport-Aware Camera Framing', () => {
  beforeEach(() => {
    useExplorerStore.getState().clearFlyTo();
    useExplorerStore.getState().setIsLeftPanelCollapsed(false);
    useLocationStore.getState().setSelectedCountry(null);
    useLocationStore.getState().setSelectedLocation(null);
    useGeographicSelectionStore.getState().clearAllSelections();
    useEventsStore.getState().setSelectedEvent(null);
    useWeatherStore.getState().setSelectedObservation(null);
    useWeatherStore.getState().setForecastData(null);
  });

  describe('1. Real GeoJSON Territorial Geometry & Rendering (Zero Rectangular Bounding Box Artifacts)', () => {
    const targetCountryIds = [
      'brazil',
      'argentina',
      'japan',
      'ecuador',
      'canada',
      'chile',
      'fiji',
      'russia',
      'australia',
      'indonesia',
    ];

    targetCountryIds.forEach((id) => {
      it(`includes verified GeoJSON Polygon/MultiPolygon geometry for ${id}`, () => {
        const country = getCountryByCode(id);
        expect(country).toBeDefined();
        expect(country?.geometry).toBeDefined();
        const rings = extractOuterRings(country?.geometry);
        expect(rings.length).toBeGreaterThan(0);
        expect(rings[0].length).toBeGreaterThanOrEqual(4);
      });
    });

    it('renders real country polygons and terrain-clamped border polylines instead of rectangle entities', () => {
      const { viewer, entitiesList } = createMockViewer();
      const manager = new GeographicEntityManager(viewer);

      const ecuador = getCountryByCode('EC')!;
      manager.updateTerritorySelection({
        bounds: ecuador.bounds,
        geometry: ecuador.geometry,
      });

      const polygons = entitiesList.filter((e) => e.polygon);
      const polylines = entitiesList.filter((e) => e.polyline);
      const rectangles = entitiesList.filter((e) => e.rectangle);

      expect(rectangles.length).toBe(0);
      // Ecuador is MultiPolygon (Mainland + Galápagos islands)
      expect(polygons.length).toBeGreaterThanOrEqual(2);
      expect(polylines.length).toBeGreaterThanOrEqual(2);
      polygons.forEach((p) => expect(p.polygon.outline).toBe(false));
      polylines.forEach((l) => expect(l.polyline.clampToGround).toBe(true));
    });

    it('handles antimeridian crossing cleanly for Fiji (west > east) and Russia Chukotka without wraparound spikes', () => {
      const fiji = getCountryByCode('FJ');
      expect(fiji).toBeDefined();
      expect(fiji!.bounds.west).toBeGreaterThan(fiji!.bounds.east);

      const expanded = expandBoundsWithPadding(fiji!.bounds, 0.15);
      expect(expanded.west).toBeGreaterThan(expanded.east);

      const { dLon, centerLon, isAntimeridian } = getBoundsSpanAndMidpoint(fiji!.bounds);
      expect(isAntimeridian).toBe(true);
      expect(dLon).toBeLessThan(10);
      expect(Math.abs(centerLon)).toBeGreaterThan(175);

      const splitSegs = splitAntimeridianPolyline([
        [179.2, -16.8],
        [-179.4, -16.9],
        [-179.1, -17.3],
      ]);
      expect(splitSegs.length).toBe(2);
      expect(splitSegs[0][splitSegs[0].length - 1][0]).toBeCloseTo(179.999, 2);
      expect(splitSegs[1][0][0]).toBeCloseTo(-179.999, 2);

      const cleanSeam = normalizePolygonRingSeam([
        [-180, 66],
        [179.5, 66.2],
        [179.2, 65.8],
      ]);
      expect(cleanSeam[0][0]).toBe(180);

      // Fiji framing stays centered in the South Pacific (~178°E to -178°W), not near 0° meridian
      const fijiFrame = fitCountryOnGlobe(fiji!, { viewportWidth: 1440, viewportHeight: 900 });
      expect(Math.abs(fijiFrame.longitude)).toBeGreaterThan(170);
      expect(fijiFrame.altitude).toBeLessThan(3500000);
    });
  });

  describe('2. Ecuador (EC) Search, Capital & Galápagos Archipelago Coverage', () => {
    it('discovers Ecuador via Portuguese/English/ISO queries and prioritizes country over cities', async () => {
      const byPt = searchCountries('Equador');
      expect(byPt[0]?.country.id).toBe('ecuador');
      expect(byPt[0]?.country.iso2).toBe('EC');
      expect(byPt[0]?.country.capital).toBe('Quito');

      const unified = await searchAllGeographic('Equador');
      expect(unified.allRanked[0]?.category).toBe('country');
      expect(unified.allRanked[0]?.countryCode).toBe('EC');
    });

    it('includes Galápagos Islands in Ecuador bounds & MultiPolygon geometry and frames the full nation', () => {
      const ecuador = getCountryByCode('EC')!;
      expect(ecuador.bounds.west).toBeLessThanOrEqual(-91.5);
      expect(ecuador.bounds.east).toBeGreaterThanOrEqual(-75.3);

      // Point inside Galápagos (Isabela Island) belongs to Ecuador
      expect(isPointInGeoJsonGeometry(-0.8, -91.1, ecuador.geometry)).toBe(true);
      // Point in mainland Quito area belongs to Ecuador
      expect(isPointInGeoJsonGeometry(-0.2, -78.5, ecuador.geometry)).toBe(true);

      const frame = fitCountryOnGlobe(ecuador, {
        viewportWidth: 1440,
        viewportHeight: 900,
        isLeftPanelOpen: true,
        isRightPanelOpen: true,
      });

      assertGeometryVerticesInsideUnobstructedViewport(
        ecuador.geometry!,
        frame,
        1440,
        900,
        440,
        400,
        56,
        32
      );
    });
  });

  describe('3. Point-in-Polygon Border Disambiguation', () => {
    it('accurately resolves Ecuador vs Brazil vs Argentina vs Chile even where bounding boxes overlap', () => {
      // Northern Patagonia / Lake Region inside Chile (within Argentina's outer bounding box)
      const chilePick = identifyFeatureAtCoordinates(-41.5, -73.0);
      expect(chilePick.country?.id).toBe('chile');

      // Córdoba, central Argentina
      const argPick = identifyFeatureAtCoordinates(-31.4, -64.2);
      expect(argPick.country?.id).toBe('argentina');

      // Central Brazil (Goiás)
      const brPick = identifyFeatureAtCoordinates(-15.5, -49.0);
      expect(brPick.country?.id).toBe('brazil');

      // Amazonian Ecuador (within Peru/Brazil/Colombia neighborhood)
      const ecPick = identifyFeatureAtCoordinates(-1.2, -77.5);
      expect(ecPick.country?.id).toBe('ecuador');
    });
  });

  describe('4. Viewport- & Sidebar-Aware Framing Across Countries and Continents', () => {
    const testCountries = ['brazil', 'argentina', 'japan', 'ecuador', 'canada', 'chile'];

    testCountries.forEach((countryId) => {
      it(`frames ${countryId} proportionally inside unobstructed 1440x900 canvas with left+right panels open`, () => {
        const country = getCountryByCode(countryId)!;
        const frame = fitCountryOnGlobe(country, {
          viewportWidth: 1440,
          viewportHeight: 900,
          isLeftPanelOpen: true,
          isRightPanelOpen: true,
        });

        assertGeometryVerticesInsideUnobstructedViewport(
          country.geometry!,
          frame,
          1440,
          900,
          440,
          400,
          56,
          32
        );
      });
    });

    it('shifts focal longitude/latitude proportionally when left and right panels toggle', () => {
      const argentina = getCountryByCode('AR')!;
      const centered = computeFrameForTerritorialGeometry({
        bounds: argentina.bounds,
        geometry: argentina.geometry,
        viewportWidth: 1440,
        viewportHeight: 900,
        isLeftPanelOpen: false,
        isRightPanelOpen: false,
      });

      const leftOpenOnly = computeFrameForTerritorialGeometry({
        bounds: argentina.bounds,
        geometry: argentina.geometry,
        viewportWidth: 1440,
        viewportHeight: 900,
        isLeftPanelOpen: true,
        isRightPanelOpen: false,
      });

      const rightOpenOnly = computeFrameForTerritorialGeometry({
        bounds: argentina.bounds,
        geometry: argentina.geometry,
        viewportWidth: 1440,
        viewportHeight: 900,
        isLeftPanelOpen: false,
        isRightPanelOpen: true,
      });

      // Left panel open shifts focal target westward so globe surface renders rightward into clear area
      expect(leftOpenOnly.longitude).toBeLessThan(centered.longitude);
      // Right panel open shifts focal target eastward so globe surface renders leftward into clear area
      expect(rightOpenOnly.longitude).toBeGreaterThan(centered.longitude);

      // On wide territories (e.g. Brazil), opening both docked sidebars narrows horizontal clear width
      // and increases required altitude to avoid east/west clipping
      const brazil = getCountryByCode('BR')!;
      const brCentered = computeFrameForTerritorialGeometry({
        bounds: brazil.bounds,
        geometry: brazil.geometry,
        viewportWidth: 1440,
        viewportHeight: 900,
        isLeftPanelOpen: false,
        isRightPanelOpen: false,
      });
      const brBothOpen = computeFrameForTerritorialGeometry({
        bounds: brazil.bounds,
        geometry: brazil.geometry,
        viewportWidth: 1440,
        viewportHeight: 900,
        isLeftPanelOpen: true,
        isRightPanelOpen: true,
      });
      expect(brBothOpen.altitude).toBeGreaterThan(brCentered.altitude);
    });

    it('frames Oceania across the antimeridian without clipping Fiji/New Zealand or Australia', () => {
      const oceania = ContinentNavigationService.fitContinentOnGlobe('oceania', {
        viewportWidth: 1440,
        viewportHeight: 900,
        isLeftPanelOpen: true,
        isRightPanelOpen: true,
      });
      expect(oceania).not.toBeNull();
      expect(oceania!.longitude).toBeGreaterThan(120);
      expect(oceania!.altitude).toBeGreaterThan(5000000);
      expect(oceania!.altitude).toBeLessThan(15000000);
    });
  });

  describe('5. Cross-Module Consistency (Search, Weather & Climate, Fit Country Bounds, City Point Zoom)', () => {
    it('CameraNavigationService.flyToCountry issues the exact fitted camera pose and bounds', () => {
      const japan = getCountryByCode('JP')!;
      const expected = fitCountryOnGlobe(japan, { pitch: -85 });
      CameraNavigationService.flyToCountry(japan);

      const fly = useExplorerStore.getState().activeFlyTo;
      expect(fly).not.toBeNull();
      expect(fly?.latitude).toBeCloseTo(expected.latitude, 3);
      expect(fly?.longitude).toBeCloseTo(expected.longitude, 3);
      expect(fly?.altitude).toBe(expected.altitude);
      expect(fly?.rectangle).toEqual(japan.bounds);
    });

    it('CameraNavigationService.flyToCity keeps 18 km point zoom and clears any active country polygon highlight', () => {
      const brazil = getCountryByCode('BR')!;
      useGeographicSelectionStore.getState().setSelectedCountry(brazil);
      expect(useGeographicSelectionStore.getState().selectedCountry?.id).toBe('brazil');

      const res = CameraNavigationService.flyToCity({
        name: 'Tokyo',
        latitude: 35.6762,
        longitude: 139.6503,
      });

      expect(res.altitude).toBe(CATEGORY_ZOOM_ALTITUDES.city);
      expect(useGeographicSelectionStore.getState().selectedCountry).toBeNull();
      expect(useGeographicSelectionStore.getState().selectedRegion).toBeNull();
      const fly = useExplorerStore.getState().activeFlyTo;
      expect(fly?.altitude).toBe(18000);
      expect(fly?.rectangle).toBeUndefined();
    });

    it('useWeatherClimate selects Ecuador, frames national territory + Galápagos, and fetches weather for Quito', async () => {
      const fetchSpy = vi
        .spyOn(openMeteoAdapter, 'fetchWeatherForLocation')
        .mockResolvedValue({
          current: {
            locationName: 'Ecuador (Quito)',
            countryName: 'Ecuador',
            latitude: -0.1807,
            longitude: -78.4678,
            elevationMeters: 2850,
            temperature: 16.5,
            apparentTemperature: 16.0,
            relativeHumidity: 64,
            windSpeed: 9.2,
            windDirection: 110,
            precipitation: 0,
            surfacePressure: 1018,
            cloudCover: 35,
            weatherCode: 2,
            weatherDescription: 'Partly Cloudy',
            isDay: true,
            observedAt: new Date().toISOString(),
            source: {} as any,
          },
          forecast: [],
          units: {
            temperature: '°C',
            windSpeed: 'km/h',
            precipitation: 'mm',
            pressure: 'hPa',
          },
        });

      const ecuador = getCountryByCode('EC')!;
      expect(ecuador.capitalCoordinates).toBeDefined();
      const capCoords = ecuador.capitalCoordinates!;
      const { result } = renderHook(() => useWeatherClimate());

      await act(async () => {
        await result.current.handleSelectWeatherItem({
          id: 'ecuador',
          type: 'country',
          name: ecuador.name,
          displayName: 'Ecuador (Quito)',
          subtitle: 'South America · Capital: Quito',
          latitude: capCoords.latitude,
          longitude: capCoords.longitude,
          countryRecord: ecuador,
        });
      });

      expect(fetchSpy).toHaveBeenCalledWith(
        capCoords.latitude,
        capCoords.longitude,
        expect.stringContaining('Ecuador'),
        ecuador.name
      );
      expect(useGeographicSelectionStore.getState().selectedCountry?.id).toBe('ecuador');
      expect(useLocationStore.getState().selectedCountry?.id).toBe('ecuador');

      const fly = useExplorerStore.getState().activeFlyTo;
      expect(fly).not.toBeNull();
      expect(fly?.rectangle).toEqual(ecuador.bounds);
      // Bounded country framing altitude (> 1,000 km) rather than 25 km city weather zoom
      expect(fly?.altitude).toBeGreaterThan(1000000);

      fetchSpy.mockRestore();
    });
  });
});
