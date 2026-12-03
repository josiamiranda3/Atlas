/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect, beforeEach } from 'vitest';
import * as Cesium from 'cesium';
import {
  createBlueMarbleBaseProvider,
  createGebcoBathymetryProvider,
  createGibsImageryProvider,
  disposeGibsProviderListeners,
  GEBCO_BATHYMETRY_LAYER,
  getDefaultGibsObservationDate,
  getGibsLayerResolutionInfo,
  getResolvedTrueColorSensorInfo,
  GIBS_BLUE_MARBLE_BASE_LAYER,
  NASA_GIBS_EPSG3857_WMTS_URL,
  NASA_GIBS_EPSG4326_WMS_URL,
  normalizeGibsObservationDate,
  resolveTrueColorGibsLayer,
  TRUECOLOR_NODATA_ALPHA_THRESHOLD,
  validateGibsConfig,
} from '@/geo-engine/imagery/gibsImageryService';
import {
  BLUE_MARBLE_BASE_LAYER_ID,
  computeActiveScaleConstraint,
  computeAdaptiveLayerCameraCommand,
  computeScaleAwareImageryComposition,
  computeSlantRangeForAltitude,
  getImageryScaleTier,
  LAYER_SCALE_POLICIES,
  MODULE_SCALE_POLICIES,
} from '@/geo-engine/imagery/imageryResolutionPolicy';
import { CameraNavigationService } from '@/core/services/cameraNavigationService';
import {
  createBaseOsmImageryProvider,
  ImageryLayerManager,
  WEBMERCATOR_MAX_LATITUDE_DEG,
} from '@/geo-engine/cesium-adapter/layers/ImageryLayer';
import { DEFAULT_LAYERS } from '@/stores/layersStore';
import { GeographicLayer } from '@/types/layers';

function createMockViewer() {
  const osmBaseLayer = { id: 'osm-base', alpha: 0.9, show: true };
  const imageryLayersList: any[] = [osmBaseLayer]; // Simulate OSM pre-added; manager mounts/tracks permanent Blue Marble base
  const imageryLayers = {
    get length() {
      return imageryLayersList.length;
    },
    get(idx: number) {
      return imageryLayersList[idx];
    },
    addImageryProvider(provider: any, index?: number) {
      const layer = { provider, imageryProvider: provider, alpha: 1.0, show: true };
      if (typeof index === 'number' && index >= 0 && index <= imageryLayersList.length) {
        imageryLayersList.splice(index, 0, layer);
      } else {
        imageryLayersList.push(layer);
      }
      return layer;
    },
    lowerToBottom(layer: any) {
      const idx = imageryLayersList.indexOf(layer);
      if (idx > 0) {
        imageryLayersList.splice(idx, 1);
        imageryLayersList.unshift(layer);
      }
    },
    raiseToTop(layer: any) {
      const idx = imageryLayersList.indexOf(layer);
      if (idx >= 0 && idx < imageryLayersList.length - 1) {
        imageryLayersList.splice(idx, 1);
        imageryLayersList.push(layer);
      }
    },
    remove(layer: any) {
      const idx = imageryLayersList.indexOf(layer);
      if (idx >= 0) {
        imageryLayersList.splice(idx, 1);
        return true;
      }
      return false;
    },
    contains(layer: any) {
      return imageryLayersList.includes(layer);
    },
  };

  return {
    viewer: {
      imageryLayers,
      isDestroyed: () => false,
    } as unknown as Cesium.Viewer,
    imageryLayersList,
    osmBaseLayer,
  };
}

describe('ATLAS EARTH — NASA GIBS & VIIRS Geospatial Integrity (Global Imagery V2)', () => {
  let mockCtx: ReturnType<typeof createMockViewer>;

  beforeEach(() => {
    mockCtx = createMockViewer();
  });

  it('configures TrueColor & permanent Blue Marble base with 512x512 EPSG:4326 GeographicTilingScheme [-90, +90] and keeps VIIRS City Lights on EPSG:3857 WebMercator', () => {
    const modis = DEFAULT_LAYERS.find((l) => l.id === 'nasa-gibs-modis-truecolor')!;
    const viirs = DEFAULT_LAYERS.find((l) => l.id === 'nasa-gibs-viirs-night-lights')!;
    const osm = DEFAULT_LAYERS.find((l) => l.id === 'osm-standard')!;

    expect(osm.enabled).toBe(true);
    expect(modis.tileMatrixSet).toBe('GoogleMapsCompatible_Level9');
    expect(modis.maxLevel).toBe(9);
    expect(modis.timeSupported).toBe(true);

    expect(viirs.tileMatrixSet).toBe('GoogleMapsCompatible_Level8');
    expect(viirs.maxLevel).toBe(8);
    expect(viirs.timeSupported).toBe(false);

    const modisProvider = createGibsImageryProvider({ layer: modis }) as Cesium.WebMapServiceImageryProvider;
    const viirsProvider = createGibsImageryProvider({ layer: viirs }) as Cesium.WebMapTileServiceImageryProvider;
    const blueMarbleProvider = createBlueMarbleBaseProvider();

    expect(modisProvider).toBeInstanceOf(Cesium.WebMapServiceImageryProvider);
    expect(modisProvider.tilingScheme).toBeInstanceOf(Cesium.GeographicTilingScheme);
    expect(modisProvider.rectangle).toEqual(Cesium.Rectangle.MAX_VALUE);
    expect(modisProvider.tileWidth).toBe(512);
    expect(modisProvider.tileHeight).toBe(512);
    expect(modisProvider.maximumLevel).toBe(8);
    // GeographicTilingScheme covers 360x180 via 2x1 root grid including both poles [-90, +90]
    expect(modisProvider.tilingScheme.getNumberOfXTilesAtLevel(0)).toBe(2);
    expect(modisProvider.tilingScheme.getNumberOfYTilesAtLevel(0)).toBe(1);

    expect(blueMarbleProvider).toBeInstanceOf(Cesium.WebMapServiceImageryProvider);
    expect(blueMarbleProvider.layers).toBe(GIBS_BLUE_MARBLE_BASE_LAYER);
    expect(blueMarbleProvider.tilingScheme).toBeInstanceOf(Cesium.GeographicTilingScheme);
    expect(blueMarbleProvider.rectangle).toEqual(Cesium.Rectangle.MAX_VALUE);
    expect(blueMarbleProvider.tileWidth).toBe(512);
    expect(blueMarbleProvider.tileHeight).toBe(512);
    expect(blueMarbleProvider.maximumLevel).toBe(7);

    expect(viirsProvider).toBeInstanceOf(Cesium.WebMapTileServiceImageryProvider);
    expect(viirsProvider.tilingScheme).toBeInstanceOf(Cesium.WebMercatorTilingScheme);
    expect(viirsProvider.hasAlphaChannel).toBe(true);
    expect(viirsProvider.tileWidth).toBe(256);
    expect(viirsProvider.tileHeight).toBe(256);
    expect(viirsProvider.maximumLevel).toBe(8);
    expect(viirsProvider.tilingScheme.getNumberOfXTilesAtLevel(2)).toBe(4);
    expect(viirsProvider.tilingScheme.getNumberOfYTilesAtLevel(2)).toBe(4);

    const gebcoProvider = createGebcoBathymetryProvider();
    expect(gebcoProvider).toBeInstanceOf(Cesium.WebMapServiceImageryProvider);
    expect(gebcoProvider.layers).toBe(GEBCO_BATHYMETRY_LAYER);
    expect(gebcoProvider.tilingScheme).toBeInstanceOf(Cesium.GeographicTilingScheme);
    expect(gebcoProvider.tileWidth).toBe(512);

    disposeGibsProviderListeners(modisProvider);
    disposeGibsProviderListeners(viirsProvider);
    disposeGibsProviderListeners(blueMarbleProvider);
    disposeGibsProviderListeners(gebcoProvider);
  });

  it('retries transient tile errors (timesRetried < 2) for both GIBS and OSM providers before surfacing fatal errors', () => {
    const modis = DEFAULT_LAYERS.find((l) => l.id === 'nasa-gibs-modis-truecolor')!;
    let errorCount = 0;
    const modisProvider = createGibsImageryProvider({
      layer: modis,
      onError: () => {
        errorCount += 1;
      },
    }) as Cesium.WebMapServiceImageryProvider;

    const transientErr = { timesRetried: 0, retry: false, message: 'transient timeout' };
    modisProvider.errorEvent.raiseEvent(transientErr as any);
    expect(transientErr.retry).toBe(true);
    expect(errorCount).toBe(0);

    const terminalErr = { timesRetried: 2, retry: false, message: 'persistent failure' };
    modisProvider.errorEvent.raiseEvent(terminalErr as any);
    expect(terminalErr.retry).toBe(false);
    expect(errorCount).toBe(1);

    const osmProvider = createBaseOsmImageryProvider();
    const osmTransientErr = { timesRetried: 1, retry: false, message: 'osm transient' };
    osmProvider.errorEvent.raiseEvent(osmTransientErr as any);
    expect(osmTransientErr.retry).toBe(true);

    disposeGibsProviderListeners(modisProvider);
  });

  it('provides factual native resolution metadata and local scale-limit notices without disabling zoom', () => {
    const modis = DEFAULT_LAYERS.find((l) => l.id === 'nasa-gibs-modis-truecolor')!;
    const viirs = DEFAULT_LAYERS.find((l) => l.id === 'nasa-gibs-viirs-night-lights')!;
    const osm = DEFAULT_LAYERS.find((l) => l.id === 'osm-standard')!;

    expect(getGibsLayerResolutionInfo(osm, '2026-11-13', 100000)).toBeNull();

    const globalTrueColor = getGibsLayerResolutionInfo(modis, '2026-11-13', 20000000)!;
    expect(globalTrueColor.nativeResolutionMeters).toBe(250);
    expect(globalTrueColor.isBeyondNativeScale).toBe(false);
    expect(globalTrueColor.scaleLimitNotice).toBeUndefined();

    const localTrueColor = getGibsLayerResolutionInfo(modis, '2026-11-13', 43000)!;
    expect(localTrueColor.isBeyondNativeScale).toBe(true);
    expect(localTrueColor.scaleLimitNotice).toContain('250 m/px');

    const localNightLights = getGibsLayerResolutionInfo(viirs, '2026-11-13', 43000)!;
    expect(localNightLights.nativeResolutionMeters).toBe(500);
    expect(localNightLights.isStaticComposite).toBe(true);
    expect(localNightLights.isBeyondNativeScale).toBe(true);
    expect(localNightLights.resolutionSummary).toContain('Static 2012');
    expect(localNightLights.scaleLimitNotice).toContain('450 km');
    expect(localNightLights.scaleLimitNotice).toContain('500 m/px');
    expect(localNightLights.alternativeSourceNote).toContain('VIIRS_Black_Marble');
  });

  it('defaults observation date to yesterday UTC so daily mosaics cover a completed orbital cycle', () => {
    const ref = new Date('2026-11-14T02:30:00.000Z');
    expect(getDefaultGibsObservationDate(ref)).toBe('2026-11-13');
    expect(normalizeGibsObservationDate('2026-11-20', ref)).toBe('2026-11-14');
    expect(normalizeGibsObservationDate('invalid-date', ref)).toBe('2026-11-13');
    expect(normalizeGibsObservationDate('2014-08-19', ref)).toBe('2014-08-19');
  });

  it('resolves gap-free VIIRS CorrectedReflectance TrueColor and accurate sensor labels per observation date', () => {
    expect(resolveTrueColorGibsLayer('MODIS_Terra_CorrectedReflectance_TrueColor', '2026-11-13')).toBe(
      'VIIRS_NOAA20_CorrectedReflectance_TrueColor'
    );
    expect(resolveTrueColorGibsLayer('MODIS_Terra_CorrectedReflectance_TrueColor', '2020-01-01')).toBe(
      'VIIRS_SNPP_CorrectedReflectance_TrueColor'
    );
    expect(resolveTrueColorGibsLayer('MODIS_Terra_CorrectedReflectance_TrueColor', '2016-06-15')).toBe(
      'VIIRS_SNPP_CorrectedReflectance_TrueColor'
    );
    expect(resolveTrueColorGibsLayer('MODIS_Terra_CorrectedReflectance_TrueColor', '2014-08-19')).toBe(
      'MODIS_Terra_CorrectedReflectance_TrueColor'
    );
    expect(resolveTrueColorGibsLayer('VIIRS_CityLights_2012', '2026-11-13')).toBe(
      'VIIRS_CityLights_2012'
    );

    const noaaInfo = getResolvedTrueColorSensorInfo('MODIS_Terra_CorrectedReflectance_TrueColor', '2026-11-13');
    expect(noaaInfo.sensorLabel).toBe('VIIRS NOAA-20');
    expect(noaaInfo.displayName).toContain('VIIRS NOAA-20');
    expect(noaaInfo.displayName).not.toContain('MODIS');

    const snppInfo = getResolvedTrueColorSensorInfo('MODIS_Terra_CorrectedReflectance_TrueColor', '2016-06-15');
    expect(snppInfo.sensorLabel).toBe('VIIRS Suomi NPP');
    expect(snppInfo.displayName).toContain('VIIRS Suomi NPP');

    const modisInfo = getResolvedTrueColorSensorInfo('MODIS_Terra_CorrectedReflectance_TrueColor', '2000-08-25');
    expect(modisInfo.sensorLabel).toBe('MODIS Terra');
    expect(modisInfo.displayName).toContain('MODIS Terra');
  });

  it('clamps maxLevel to the TileMatrixSet ceiling and supports Thermal Anomalies 2km over 512x512 EPSG:4326 WMS', () => {
    const validated = validateGibsConfig({
      wmtsLayerName: 'VIIRS_CityLights_2012',
      tileMatrixSet: 'GoogleMapsCompatible_Level8',
      format: 'image/jpeg',
      maxLevel: 12,
    });
    expect(validated.valid).toBe(true);
    expect(validated.maxLevel).toBe(8);

    const thermalLayer = DEFAULT_LAYERS.find((l) => l.id === 'nasa-gibs-thermal-anomalies')!;
    const thermalValidation = validateGibsConfig(thermalLayer);
    expect(thermalValidation.valid).toBe(true);
    expect(thermalValidation.tileMatrixSet).toBe('2km');

    const thermalProvider = createGibsImageryProvider({
      layer: thermalLayer,
      selectedDate: '2026-11-13',
    }) as Cesium.WebMapServiceImageryProvider;
    expect(thermalProvider).toBeInstanceOf(Cesium.WebMapServiceImageryProvider);
    expect(thermalProvider.url).toContain(NASA_GIBS_EPSG4326_WMS_URL);
    expect((thermalProvider as any)._resource.queryParameters.transparent).toBe('true');
    expect((thermalProvider as any)._resource.queryParameters.time).toBe('2026-11-13');
    expect(thermalProvider.layers).toBe('MODIS_Terra_Thermal_Anomalies_All');
    expect(thermalProvider.tileWidth).toBe(512);
    expect(thermalProvider.tileHeight).toBe(512);
    expect(thermalProvider.maximumLevel).toBe(11);

    disposeGibsProviderListeners(thermalProvider);
  });

  it('configures EPSG:4326 WMS URLs for time-supported TrueColor and preserves static EPSG:3857 WMTS for VIIRS City Lights', () => {
    const modis = DEFAULT_LAYERS.find((l) => l.id === 'nasa-gibs-modis-truecolor')!;
    const viirs = DEFAULT_LAYERS.find((l) => l.id === 'nasa-gibs-viirs-night-lights')!;

    const modisRecentProvider = createGibsImageryProvider({ layer: modis, selectedDate: '2026-11-13' }) as Cesium.WebMapServiceImageryProvider;
    const modisHistoricalProvider = createGibsImageryProvider({ layer: modis, selectedDate: '2000-08-25' }) as Cesium.WebMapServiceImageryProvider;
    const viirsProvider = createGibsImageryProvider({ layer: viirs, selectedDate: '2026-11-13' }) as Cesium.WebMapTileServiceImageryProvider;

    expect(modisRecentProvider.url).toContain(NASA_GIBS_EPSG4326_WMS_URL);
    expect((modisRecentProvider as any)._resource.queryParameters.time).toBe('2026-11-13');
    expect(modisRecentProvider.layers).toBe('VIIRS_NOAA20_CorrectedReflectance_TrueColor');

    expect(modisHistoricalProvider.url).toContain(NASA_GIBS_EPSG4326_WMS_URL);
    expect((modisHistoricalProvider as any)._resource.queryParameters.time).toBe('2000-08-25');
    expect(modisHistoricalProvider.layers).toBe('MODIS_Terra_CorrectedReflectance_TrueColor');

    expect(viirsProvider.url).toContain(NASA_GIBS_EPSG3857_WMTS_URL);
    expect(viirsProvider.url).toContain('VIIRS_CityLights_2012');
    expect(viirsProvider.dimensions).toBeUndefined();

    disposeGibsProviderListeners(modisRecentProvider);
    disposeGibsProviderListeners(modisHistoricalProvider);
    disposeGibsProviderListeners(viirsProvider);
  });

  it('ImageryLayerManager mounts OSM polar continuity caps to eliminate +/-85.05 deg black dots, hides OSM under TrueColor and CityLights, preserves stack order, and disposes cleanly', () => {
    const manager = new ImageryLayerManager(mockCtx.viewer);
    const cloneLayers = (): GeographicLayer[] => DEFAULT_LAYERS.map((l) => ({ ...l }));

    // 0. Initial sync (only OSM enabled) -> BlueMarble (0), South & North OSM polar caps (1,2), OSM (3)
    let layers = cloneLayers();
    manager.sync(layers, '2026-11-13');
    expect(mockCtx.imageryLayersList).toHaveLength(4);
    expect(mockCtx.imageryLayersList[0].provider.layers).toBe(GIBS_BLUE_MARBLE_BASE_LAYER);
    expect(mockCtx.imageryLayersList[1].provider).toBeInstanceOf(Cesium.SingleTileImageryProvider);
    expect(mockCtx.imageryLayersList[2].provider).toBeInstanceOf(Cesium.SingleTileImageryProvider);
    expect(mockCtx.imageryLayersList[3]).toBe(mockCtx.osmBaseLayer);
    expect(mockCtx.osmBaseLayer.show).toBe(true);
    expect(mockCtx.imageryLayersList[1].show).toBe(true);
    expect(mockCtx.imageryLayersList[2].show).toBe(true);
    expect(manager.hasBlueMarbleBaseLayer()).toBe(true);
    expect(manager.hasOsmPolarContinuityLayers()).toBe(true);
    expect(WEBMERCATOR_MAX_LATITUDE_DEG).toBeCloseTo(85.051129, 5);

    const blueMarbleInstance = mockCtx.imageryLayersList[0];

    // 1. Enable VIIRS City Lights alone -> uses nocturnal luminance-to-alpha transparency so OSM & polar caps REMAIN VISIBLE beneath it
    layers = layers.map((l) =>
      l.id === 'nasa-gibs-viirs-night-lights' ? { ...l, enabled: true, opacity: 0.9 } : l
    );
    manager.sync(layers, '2026-11-13', 20000000);
    expect(mockCtx.imageryLayersList).toHaveLength(5);
    expect(mockCtx.osmBaseLayer.show).toBe(true);
    expect(mockCtx.imageryLayersList[1].show).toBe(true);
    expect(mockCtx.imageryLayersList[2].show).toBe(true);
    expect(mockCtx.imageryLayersList[4].provider.url).toContain('VIIRS_CityLights_2012');
    expect(mockCtx.imageryLayersList[4].provider.hasAlphaChannel).toBe(true);

    // Disable City Lights -> OSM and polar caps stay cleanly visible
    layers = layers.map((l) =>
      l.id === 'nasa-gibs-viirs-night-lights' ? { ...l, enabled: false } : l
    );
    manager.sync(layers, '2026-11-13', 20000000);
    expect(mockCtx.osmBaseLayer.show).toBe(true);
    expect(mockCtx.imageryLayersList[1].show).toBe(true);
    expect(mockCtx.imageryLayersList[2].show).toBe(true);

    // 2. Enable Thermal Anomalies FIRST, then enable TrueColor -> deterministic stack ensures Thermal sits ABOVE TrueColor
    layers = layers.map((l) =>
      l.id === 'nasa-gibs-thermal-anomalies' ? { ...l, enabled: true, opacity: 0.9 } : l
    );
    manager.sync(layers, '2026-11-13');
    expect(mockCtx.imageryLayersList).toHaveLength(5);
    expect(mockCtx.osmBaseLayer.show).toBe(true); // OSM stays visible with Thermal PNG when opaque layers are off

    layers = layers.map((l) =>
      l.id === 'nasa-gibs-modis-truecolor' ? { ...l, enabled: true, opacity: 0.8 } : l
    );
    manager.sync(layers, '2026-11-13');
    expect(mockCtx.imageryLayersList).toHaveLength(6);
    expect(mockCtx.imageryLayersList[0]).toBe(blueMarbleInstance); // Never duplicated
    expect(mockCtx.imageryLayersList[3]).toBe(mockCtx.osmBaseLayer);
    expect(mockCtx.osmBaseLayer.show).toBe(false); // Suppressed cleanly under TrueColor to prevent +/-85.05 deg seams
    expect(mockCtx.imageryLayersList[1].show).toBe(false);
    expect(mockCtx.imageryLayersList[2].show).toBe(false);
    expect(mockCtx.imageryLayersList[4].provider.layers).toBe('VIIRS_NOAA20_CorrectedReflectance_TrueColor');
    expect(mockCtx.imageryLayersList[5].provider.layers).toBe('MODIS_Terra_Thermal_Anomalies_All');

    const trueColorEntry = mockCtx.imageryLayersList[4];
    const initialTrueColorProvider = trueColorEntry.provider;
    expect(trueColorEntry.alpha).toBe(0.8);
    expect(trueColorEntry.colorToAlpha).toEqual(Cesium.Color.BLACK);
    expect(trueColorEntry.colorToAlphaThreshold).toBeCloseTo(TRUECOLOR_NODATA_ALPHA_THRESHOLD, 4);
    expect(mockCtx.imageryLayersList[5].colorToAlpha).toBeUndefined(); // Thermal uses native PNG alpha

    // 3. Adjust TrueColor opacity -> provider MUST NOT be recreated & BlueMarble remains single instance
    layers = layers.map((l) =>
      l.id === 'nasa-gibs-modis-truecolor' ? { ...l, opacity: 0.45 } : l
    );
    manager.sync(layers, '2026-11-13');
    expect(mockCtx.imageryLayersList).toHaveLength(6);
    expect(mockCtx.imageryLayersList[0]).toBe(blueMarbleInstance);
    expect(mockCtx.imageryLayersList[4].provider).toBe(initialTrueColorProvider);
    expect(mockCtx.imageryLayersList[4].alpha).toBe(0.45);

    // 4. Also enable VIIRS City Lights -> ordered between TrueColor and Thermal without colorToAlpha
    layers = layers.map((l) =>
      l.id === 'nasa-gibs-viirs-night-lights' ? { ...l, enabled: true, opacity: 0.9 } : l
    );
    manager.sync(layers, '2026-11-13');
    expect(mockCtx.imageryLayersList).toHaveLength(7);
    expect(mockCtx.imageryLayersList[4].provider.layers).toBe('VIIRS_NOAA20_CorrectedReflectance_TrueColor');
    expect(mockCtx.imageryLayersList[5].provider.url).toContain('VIIRS_CityLights_2012');
    expect(mockCtx.imageryLayersList[5].colorToAlpha).toBeUndefined();
    expect(mockCtx.imageryLayersList[6].provider.layers).toBe('MODIS_Terra_Thermal_Anomalies_All');
    const viirsProvider = mockCtx.imageryLayersList[5].provider;

    // 5. Change selectedDate -> TrueColor & Thermal update for new date, static VIIRS & BlueMarble stay untouched
    layers = layers.map((l) =>
      l.timeSupported ? { ...l, currentTime: '2024-07-28' } : l
    );
    manager.sync(layers, '2024-07-28');
    expect(mockCtx.imageryLayersList).toHaveLength(7);
    expect(mockCtx.imageryLayersList[0]).toBe(blueMarbleInstance);
    const updatedTrueColorEntry = mockCtx.imageryLayersList.find(
      (x) => x.provider?.layers === 'VIIRS_NOAA20_CorrectedReflectance_TrueColor'
    );
    const sameViirsEntry = mockCtx.imageryLayersList.find(
      (x) => x.provider?.url?.includes('VIIRS_CityLights_2012')
    );
    expect(updatedTrueColorEntry.provider).not.toBe(initialTrueColorProvider);
    expect(updatedTrueColorEntry.provider._resource.queryParameters.time).toBe('2024-07-28');
    expect(sameViirsEntry.provider).toBe(viirsProvider);

    // 6. Disable all scientific GIBS layers -> BlueMarble base REMAINS permanently at index 0 and OSM + polar caps restore cleanly
    layers = layers.map((l) =>
      l.id === 'osm-standard' ? { ...l, enabled: true, opacity: 0.9 } : { ...l, enabled: false }
    );
    manager.sync(layers, '2024-07-28');
    expect(mockCtx.imageryLayersList).toHaveLength(4);
    expect(mockCtx.imageryLayersList[0]).toBe(blueMarbleInstance);
    expect(mockCtx.imageryLayersList[0].show).toBe(true);
    expect(mockCtx.imageryLayersList[3]).toBe(mockCtx.osmBaseLayer);
    expect(mockCtx.osmBaseLayer.show).toBe(true);
    expect(mockCtx.osmBaseLayer.alpha).toBe(0.9);
    expect(mockCtx.imageryLayersList[1].show).toBe(true);
    expect(mockCtx.imageryLayersList[2].show).toBe(true);
    expect(manager.hasActiveGibsLayer()).toBe(false);

    // 7. Toggle OSM off -> OSM + polar caps hide; at global scale pure Blue Marble remains visible [-90, +90]
    layers = layers.map((l) =>
      l.id === 'osm-standard' ? { ...l, enabled: false } : l
    );
    manager.sync(layers, '2024-07-28', 20000000);
    expect(mockCtx.osmBaseLayer.show).toBe(false);
    expect(mockCtx.imageryLayersList[1].show).toBe(false);
    expect(mockCtx.imageryLayersList[2].show).toBe(false);
    expect(mockCtx.imageryLayersList[0].show).toBe(true);
    expect(mockCtx.imageryLayersList[0].alpha).toBe(1.0);

    // 8. Dispose manager -> cleans up owned Blue Marble layer and OSM polar continuity layers safely
    manager.dispose();
    expect(mockCtx.imageryLayersList).toHaveLength(1);
    expect(mockCtx.imageryLayersList[0]).toBe(mockCtx.osmBaseLayer);
    expect(manager.hasOsmPolarContinuityLayers()).toBe(false);
  });

  it('transitions TrueColor smoothly to OpenStreetMap during Salvador urban zoom (and restores on zoom-out) while preserving user selection, opacity, and Thermal vectors', () => {
    const manager = new ImageryLayerManager(mockCtx.viewer);
    const layers = DEFAULT_LAYERS.map((l) =>
      l.id === 'nasa-gibs-modis-truecolor' || l.id === 'nasa-gibs-thermal-anomalies'
        ? { ...l, enabled: true, opacity: 0.45 }
        : { ...l }
    );

    expect(getImageryScaleTier(20000000)).toBe('global');
    expect(getImageryScaleTier(450000)).toBe('regional');
    expect(getImageryScaleTier(43000)).toBe('urban');

    // 1. Global orbital view (20,000 km) -> TrueColor active at exact user opacity 0.45, OSM suppressed
    manager.sync(layers, '2026-11-13', 20000000);
    const trueColorEntry = mockCtx.imageryLayersList.find(
      (x) => x.provider?.layers === 'VIIRS_NOAA20_CorrectedReflectance_TrueColor'
    )!;
    const thermalEntry = mockCtx.imageryLayersList.find(
      (x) => x.provider?.layers === 'MODIS_Terra_Thermal_Anomalies_All'
    )!;
    const initialProvider = trueColorEntry.provider;

    expect(trueColorEntry.show).toBe(true);
    expect(trueColorEntry.alpha).toBe(0.45);
    expect(mockCtx.osmBaseLayer.show).toBe(false);

    // 2. Mid-transition regional-urban altitude (150 km) -> smooth crossfade between TrueColor and OSM
    manager.updateCameraAltitude(150000);
    expect(trueColorEntry.provider).toBe(initialProvider); // Never recreated
    expect(trueColorEntry.show).toBe(true);
    expect(trueColorEntry.alpha).toBeGreaterThan(0);
    expect(trueColorEntry.alpha).toBeLessThan(0.45);
    expect(mockCtx.osmBaseLayer.show).toBe(true);
    expect(mockCtx.osmBaseLayer.alpha).toBeGreaterThan(0);

    // 3. Salvador urban zoom (43 km) -> crisp OSM dominates, blurry 250m TrueColor hides, crisp Thermal vectors stay visible
    manager.updateCameraAltitude(43000);
    expect(trueColorEntry.show).toBe(false);
    expect(trueColorEntry.alpha).toBe(0);
    expect(mockCtx.osmBaseLayer.show).toBe(true);
    expect(mockCtx.osmBaseLayer.alpha).toBeCloseTo(0.9, 4);
    expect(thermalEntry.show).toBe(true);
    expect(thermalEntry.alpha).toBe(0.45);
    expect(manager.getCurrentComposition()?.decisions.get('nasa-gibs-modis-truecolor')?.userEnabled).toBe(true);
    expect(manager.getCurrentComposition()?.decisions.get('nasa-gibs-modis-truecolor')?.visibilityState).toBe('hidden_by_scale');

    // 4. Zoom back out to orbital altitude (5,000 km) -> TrueColor restores cleanly with preserved 0.45 opacity
    manager.updateCameraAltitude(5000000);
    expect(trueColorEntry.provider).toBe(initialProvider);
    expect(trueColorEntry.show).toBe(true);
    expect(trueColorEntry.alpha).toBe(0.45);
    expect(mockCtx.osmBaseLayer.show).toBe(false);

    // 5. Even when user disables OSM, TrueColor STILL obeys its own 80 km scale limit so blurry 250 m pixels never stretch
    const osmDisabledLayers = layers.map((l) =>
      l.id === 'osm-standard' ? { ...l, enabled: false } : l
    );
    const noOsmComp = computeScaleAwareImageryComposition({
      layers: osmDisabledLayers,
      cameraAltitudeMeters: 43000,
      selectedDate: '2026-11-13',
    });
    expect(noOsmComp.osmVisible).toBe(false);
    expect(noOsmComp.decisions.get('nasa-gibs-modis-truecolor')?.effectiveShow).toBe(false);
    expect(noOsmComp.decisions.get('nasa-gibs-thermal-anomalies')?.effectiveShow).toBe(true);

    manager.dispose();
  });

  it('enforces independent scale limits for VIIRS City Lights (420->150 km), GEBCO (400->140 km), and Blue Marble (380->130 km) without blocking OSM or modules', () => {
    const manager = new ImageryLayerManager(mockCtx.viewer);
    const layers = DEFAULT_LAYERS.map((l) =>
      l.id === 'nasa-gibs-viirs-night-lights' || l.id === 'gebco-bathymetry'
        ? { ...l, enabled: true, opacity: l.id === 'nasa-gibs-viirs-night-lights' ? 0.72 : 0.65 }
        : { ...l }
    );

    // Verify independent thresholds configured in centralized registry
    expect(LAYER_SCALE_POLICIES['osm-standard'].minDisplayAltitudeMeters).toBe(0);
    expect(LAYER_SCALE_POLICIES['nasa-gibs-modis-truecolor'].minDisplayAltitudeMeters).toBe(80000);
    expect(LAYER_SCALE_POLICIES['nasa-gibs-viirs-night-lights'].minDisplayAltitudeMeters).toBe(150000);
    expect(LAYER_SCALE_POLICIES['gebco-bathymetry'].minDisplayAltitudeMeters).toBe(140000);
    expect(LAYER_SCALE_POLICIES[BLUE_MARBLE_BASE_LAYER_ID].minDisplayAltitudeMeters).toBe(130000);
    expect(LAYER_SCALE_POLICIES['nasa-gibs-thermal-anomalies'].minDisplayAltitudeMeters).toBe(0);

    // Global altitude (2,000 km) -> City Lights, GEBCO, Blue Marble, and OSM all visible
    manager.sync(layers, '2026-11-13', 2000000);
    const blueMarbleEntry = mockCtx.imageryLayersList[0];
    const cityLightsEntry = mockCtx.imageryLayersList.find((x) =>
      x.provider?.url?.includes('VIIRS_CityLights_2012')
    )!;
    const gebcoEntry = mockCtx.imageryLayersList.find((x) => x.provider?.layers === 'GEBCO_LATEST')!;
    const cityLightsProvider = cityLightsEntry.provider;

    expect(cityLightsEntry.show).toBe(true);
    expect(cityLightsEntry.alpha).toBe(0.72);
    expect(gebcoEntry.show).toBe(true);
    expect(gebcoEntry.alpha).toBe(0.65);
    expect(blueMarbleEntry.show).toBe(true);
    expect(blueMarbleEntry.alpha).toBe(1.0);
    expect(mockCtx.osmBaseLayer.show).toBe(true); // Never blocked by City Lights or GEBCO

    // Altitude 280 km -> City Lights & GEBCO fading smoothly, while TrueColor limit (220 km) would still be active
    manager.updateCameraAltitude(280000);
    expect(cityLightsEntry.show).toBe(true);
    expect(cityLightsEntry.alpha).toBeLessThan(0.72);
    expect(gebcoEntry.show).toBe(true);
    expect(gebcoEntry.alpha).toBeLessThan(0.65);
    expect(mockCtx.osmBaseLayer.show).toBe(true);

    // Altitude 100 km -> City Lights (< 150 km), GEBCO (< 140 km), and Blue Marble (< 130 km under OSM) hidden; OSM stays 100% crisp
    manager.updateCameraAltitude(100000);
    expect(cityLightsEntry.show).toBe(false);
    expect(gebcoEntry.show).toBe(false);
    expect(blueMarbleEntry.show).toBe(false);
    expect(mockCtx.osmBaseLayer.show).toBe(true);
    expect(mockCtx.osmBaseLayer.alpha).toBeCloseTo(0.9, 4);

    // Urban Salvador street zoom (500 m) -> OSM totally free; zoom back out to 1,000 km restores exact user opacities without recreating providers
    manager.updateCameraAltitude(500);
    expect(mockCtx.osmBaseLayer.show).toBe(true);
    manager.updateCameraAltitude(1000000);
    expect(cityLightsEntry.provider).toBe(cityLightsProvider);
    expect(cityLightsEntry.show).toBe(true);
    expect(cityLightsEntry.alpha).toBe(0.72);
    expect(gebcoEntry.show).toBe(true);
    expect(gebcoEntry.alpha).toBe(0.65);
    expect(blueMarbleEntry.show).toBe(true);
    expect(blueMarbleEntry.alpha).toBe(1.0);

    // Scenario 4: Blue Marble with OSM disabled -> maintains full continuous global representation (alpha = 1.0, never dark void)
    const osmOffLayers = DEFAULT_LAYERS.map((l) =>
      l.id === 'osm-standard' ? { ...l, enabled: false } : { ...l }
    );
    const bmUrbanComp = computeScaleAwareImageryComposition({
      layers: osmOffLayers,
      cameraAltitudeMeters: 25000,
      selectedDate: '2026-11-13',
    });
    expect(bmUrbanComp.osmVisible).toBe(false);
    expect(bmUrbanComp.blueMarbleDecision.effectiveShow).toBe(true);
    expect(bmUrbanComp.blueMarbleDecision.effectiveAlpha).toBe(1.0);
    expect(bmUrbanComp.blueMarbleDecision.visibilityState).toBe('active');

    // Audit of all non-raster modules confirms zero indiscriminate altitude blocks
    expect(MODULE_SCALE_POLICIES.weather.hasAltitudeLimit).toBe(false);
    expect(MODULE_SCALE_POLICIES.events.hasAltitudeLimit).toBe(false);
    expect(MODULE_SCALE_POLICIES.oceans.hasAltitudeLimit).toBe(false);
    expect(MODULE_SCALE_POLICIES.space.hasAltitudeLimit).toBe(false);
    expect(MODULE_SCALE_POLICIES.discovery.hasAltitudeLimit).toBe(false);
    expect(MODULE_SCALE_POLICIES.measurements.hasAltitudeLimit).toBe(false);

    // Confirm CameraNavigationService allows free urban navigation to Salvador regardless of active NASA layers
    const navResult = CameraNavigationService.flyToCity({
      name: 'Salvador',
      latitude: -12.9714,
      longitude: -38.5014,
    });
    expect(navResult.success).toBe(true);
    expect(navResult.altitude).toBe(18000);

    manager.dispose();
  });

  it('recovers cleanly via network fallback when repeated fatal tile errors occur and restores on re-toggle', () => {
    const manager = new ImageryLayerManager(mockCtx.viewer);
    let layers = DEFAULT_LAYERS.map((l) =>
      l.id === 'nasa-gibs-modis-truecolor' ? { ...l, enabled: true, opacity: 0.85 } : { ...l }
    );

    manager.sync(layers, '2026-11-13', 20000000);
    const trueColorEntry = mockCtx.imageryLayersList.find(
      (x) => x.provider?.layers === 'VIIRS_NOAA20_CorrectedReflectance_TrueColor'
    )!;
    expect(trueColorEntry.show).toBe(true);
    expect(mockCtx.osmBaseLayer.show).toBe(false);

    // Simulate 6 fatal tile failures (past retry budget timesRetried >= 2)
    for (let i = 0; i < 6; i++) {
      trueColorEntry.provider.errorEvent.raiseEvent({
        timesRetried: 2,
        retry: false,
        message: 'network failure',
      });
    }

    expect(manager.getFailedLayerIds().has('nasa-gibs-modis-truecolor')).toBe(true);
    expect(trueColorEntry.show).toBe(false);
    expect(mockCtx.osmBaseLayer.show).toBe(true);
    expect(mockCtx.imageryLayersList[0].show).toBe(true); // Permanent BlueMarble untouched

    // Toggling off clears failed flag so re-enabling attempts fresh loading
    layers = layers.map((l) =>
      l.id === 'nasa-gibs-modis-truecolor' ? { ...l, enabled: false } : l
    );
    manager.sync(layers, '2026-11-13', 20000000);
    expect(manager.getFailedLayerIds().has('nasa-gibs-modis-truecolor')).toBe(false);

    manager.dispose();
  });

  it('adapts camera automatically to safe clarity altitude on restricted layer selection, preserves coordinates/heading/pitch, prevents loops, and releases zoom floor on disable', () => {
    const salvadorCenter = { latitude: -12.9714, longitude: -38.5014 };
    const urbanCamera = {
      latitude: -13.05,
      longitude: -38.49,
      altitude: 20000, // ~20 km urban Salvador
      heading: 18,
      pitch: -60,
    };

    // 1. Default OSM + Thermal Anomalies (vector) impose zero altitude restriction & trigger zero adaptation
    const osmAndThermal = DEFAULT_LAYERS.map((l) =>
      l.id === 'nasa-gibs-thermal-anomalies' ? { ...l, enabled: true } : { ...l }
    );
    const baseConstraint = computeActiveScaleConstraint(osmAndThermal);
    expect(baseConstraint.hasRestriction).toBe(false);
    expect(baseConstraint.minSafeAltitudeMeters).toBe(0);

    const noAdaptResult = computeAdaptiveLayerCameraCommand({
      layers: osmAndThermal,
      previousRestrictedLayerIds: [],
      currentCamera: urbanCamera,
      focalCenter: salvadorCenter,
    });
    expect(noAdaptResult.shouldAdapt).toBe(false);

    // 2. Enabling VIIRS NOAA-20 TrueColor at 20 km -> adapts smoothly to 240 km vertical (slant-compensated for -60°) over Salvador
    const withTrueColor = DEFAULT_LAYERS.map((l) =>
      l.id === 'nasa-gibs-modis-truecolor' ? { ...l, enabled: true, opacity: 0.85 } : { ...l }
    );
    const tcAdapt = computeAdaptiveLayerCameraCommand({
      layers: withTrueColor,
      previousRestrictedLayerIds: [],
      currentCamera: urbanCamera,
      focalCenter: salvadorCenter,
    });
    expect(tcAdapt.shouldAdapt).toBe(true);
    expect(tcAdapt.constraint.hasRestriction).toBe(true);
    expect(tcAdapt.constraint.minSafeAltitudeMeters).toBe(240000);
    expect(tcAdapt.flyToCommand?.targetVerticalAltitudeMeters).toBe(240000);
    expect(tcAdapt.flyToCommand?.altitude).toBe(computeSlantRangeForAltitude(240000, -60));
    expect(tcAdapt.flyToCommand?.altitude).toBeGreaterThan(240000);
    expect(tcAdapt.flyToCommand?.latitude).toBeCloseTo(salvadorCenter.latitude, 4);
    expect(tcAdapt.flyToCommand?.longitude).toBeCloseTo(salvadorCenter.longitude, 4);
    expect(tcAdapt.flyToCommand?.heading).toBe(18);
    expect(tcAdapt.flyToCommand?.pitch).toBe(-60);

    // 3. Re-evaluating with same active restricted IDs (or after camera adapts) NEVER triggers a loop
    const loopCheck = computeAdaptiveLayerCameraCommand({
      layers: withTrueColor,
      previousRestrictedLayerIds: tcAdapt.nextRestrictedLayerIds,
      currentCamera: { ...urbanCamera, altitude: 240000 },
      focalCenter: salvadorCenter,
    });
    expect(loopCheck.shouldAdapt).toBe(false);

    // 4. Simultaneously enabling VIIRS City Lights adapts further to stricter 450 km max floor without touching TrueColor selection/opacity
    const withBoth = withTrueColor.map((l) =>
      l.id === 'nasa-gibs-viirs-night-lights' ? { ...l, enabled: true, opacity: 0.9 } : l
    );
    const bothAdapt = computeAdaptiveLayerCameraCommand({
      layers: withBoth,
      previousRestrictedLayerIds: tcAdapt.nextRestrictedLayerIds,
      currentCamera: { ...urbanCamera, altitude: 240000 },
      focalCenter: salvadorCenter,
    });
    expect(bothAdapt.shouldAdapt).toBe(true);
    expect(bothAdapt.constraint.minSafeAltitudeMeters).toBe(450000);
    expect(bothAdapt.constraint.governingLayerId).toBe('nasa-gibs-viirs-night-lights');
    expect(bothAdapt.constraint.restrictedLayerIds).toEqual([
      'nasa-gibs-modis-truecolor',
      'nasa-gibs-viirs-night-lights',
    ]);
    expect(withBoth.find((l) => l.id === 'nasa-gibs-modis-truecolor')?.opacity).toBe(0.85);

    // 5. GEBCO bathymetry alone at 20 km adapts to 420 km safe floor
    const withGebco = DEFAULT_LAYERS.map((l) =>
      l.id === 'gebco-bathymetry' ? { ...l, enabled: true } : { ...l }
    );
    const gebcoAdapt = computeAdaptiveLayerCameraCommand({
      layers: withGebco,
      previousRestrictedLayerIds: [],
      currentCamera: { ...urbanCamera, pitch: -90 },
      focalCenter: salvadorCenter,
    });
    expect(gebcoAdapt.shouldAdapt).toBe(true);
    expect(gebcoAdapt.flyToCommand?.targetVerticalAltitudeMeters).toBe(420000);
    expect(gebcoAdapt.flyToCommand?.altitude).toBe(420000);

    // 6. Disabling City Lights relaxes constraint back to 240 km; disabling TrueColor immediately restores unrestricted urban zoom
    const relaxedToTrueColor = withBoth.map((l) =>
      l.id === 'nasa-gibs-viirs-night-lights' ? { ...l, enabled: false } : l
    );
    expect(computeActiveScaleConstraint(relaxedToTrueColor).minSafeAltitudeMeters).toBe(240000);

    const unlocked = relaxedToTrueColor.map((l) =>
      l.id === 'nasa-gibs-modis-truecolor' ? { ...l, enabled: false } : l
    );
    const unlockedConstraint = computeActiveScaleConstraint(unlocked);
    expect(unlockedConstraint.hasRestriction).toBe(false);
    expect(unlockedConstraint.minSafeAltitudeMeters).toBe(0);
  });
});


