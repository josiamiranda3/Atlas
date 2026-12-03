/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as Cesium from 'cesium';
import { GeographicLayer } from '@/types/layers';

export interface GibsProviderValidation {
  valid: boolean;
  error?: string;
  normalizedLayerName?: string;
  tileMatrixSet?: string;
  format?: string;
  maxLevel?: number;
}

export interface GibsLayerResolutionInfo {
  nativeResolutionMeters: number;
  recommendedMinAltitudeMeters: number;
  isStaticComposite: boolean;
  isBeyondNativeScale: boolean;
  resolutionSummary: string;
  scaleLimitNotice?: string;
  alternativeSourceNote?: string;
}

export interface GibsResolvedSensorInfo {
  wmtsLayerName: string;
  sensorLabel: string;
  displayName: string;
  description: string;
  attribution: string;
}

/**
 * Standard NASA GIBS EPSG:3857 (Web Mercator) KVP WMTS Endpoint for static/3857 overlays
 * such as VIIRS_CityLights_2012.
 * Official NASA EOSDIS GIBS API: https://nasa-gibs.github.io/gibs-api-docs/
 */
export const NASA_GIBS_EPSG3857_WMTS_URL = 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/wmts.cgi';

/**
 * Standard NASA GIBS EPSG:4326 (WGS84 Geographic) WMS Endpoint covering [-180, +180] x [-90, +90].
 * Avoids the WebMercator +/-85.051129 deg polar cutoff so both North and South Poles render
 * without uncovered circular polar holes.
 */
export const NASA_GIBS_EPSG4326_WMS_URL = 'https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi';

export const GEBCO_WMS_URL = 'https://wms.gebco.net/mapserv';
export const GEBCO_BATHYMETRY_LAYER = 'GEBCO_LATEST';

export const GIBS_BLUE_MARBLE_BASE_LAYER = 'BlueMarble_NextGeneration';
export const GIBS_POLAR_BACKING_LAYER = GIBS_BLUE_MARBLE_BASE_LAYER;

/**
 * Near-zero black threshold (0.016 ≈ 4 / 255) calibrated for NASA GIBS JPEG TrueColor
 * composites where unlit Polar Night and pre-2015 MODIS inter-orbit wedges are stored
 * as RGB(0,0,0) with slight JPEG quantization (<= 4), while preserving >99.99% of
 * sunlit dark ocean and shadow reflectance (typically RGB >= 8-40).
 *
 * Product limitation (verified via NASA GIBS WMS GetCapabilities & image/png TRANSPARENT=TRUE):
 * NASA GIBS CorrectedReflectance TrueColor products do not publish an alpha channel or
 * companion pixel-validity mask layer (even RGBA PNG WMS responses return alpha=255 everywhere).
 */
export const TRUECOLOR_NODATA_ALPHA_THRESHOLD = 0.016;

const providerListenerCleanups = new WeakMap<object, () => void>();

/**
 * Invokes and detaches any stored Cesium Event listener cleanup for a GIBS imagery provider.
 */
export function disposeGibsProviderListeners(provider: unknown): void {
  if (!provider || typeof provider !== 'object') return;
  const cleanup = providerListenerCleanups.get(provider);
  if (cleanup) {
    try {
      cleanup();
    } catch {
      // Ignore cleanup errors on already-destroyed Cesium providers
    }
    providerListenerCleanups.delete(provider);
  }
}

function attachRetryableGibsErrorListener(
  provider: { errorEvent: Cesium.Event },
  label: string,
  onError?: (error: unknown) => void
): void {
  const removeListener = provider.errorEvent.addEventListener(
    (tileProviderError: Cesium.TileProviderError) => {
      if (
        tileProviderError &&
        typeof tileProviderError.timesRetried === 'number' &&
        tileProviderError.timesRetried < 2
      ) {
        tileProviderError.retry = true;
        return;
      }
      console.warn(
        `[NASA GIBS] ${label} tile error:`,
        tileProviderError?.message || tileProviderError
      );
      if (onError) onError(tileProviderError);
    }
  );
  if (typeof removeListener === 'function') {
    providerListenerCleanups.set(provider, removeListener);
  }
}

/**
 * Supported NASA GIBS EPSG:3857 TileMatrixSets mapped to their exact server max zoom level.
 */
export const GIBS_EPSG3857_TILE_MATRIX_MAX_LEVELS: Record<string, number> = {
  GoogleMapsCompatible_Level6: 6,
  GoogleMapsCompatible_Level7: 7,
  GoogleMapsCompatible_Level8: 8,
  GoogleMapsCompatible_Level9: 9,
};

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Returns the most recent completed UTC observation date (yesterday UTC) in YYYY-MM-DD.
 * Polar-orbiting satellites complete ~14-15 orbits across a full 24h UTC day;
 * querying today's incomplete UTC date leaves unscanned orbital swath gaps across the globe.
 */
export function getDefaultGibsObservationDate(referenceDate: Date = new Date()): string {
  const completed = new Date(
    Date.UTC(
      referenceDate.getUTCFullYear(),
      referenceDate.getUTCMonth(),
      referenceDate.getUTCDate() - 1
    )
  );
  return completed.toISOString().split('T')[0];
}

/**
 * Validates and normalizes an observation date string to YYYY-MM-DD,
 * clamping future dates to today UTC and falling back cleanly when invalid.
 */
export function normalizeGibsObservationDate(
  candidateDate?: string,
  referenceDate: Date = new Date()
): string {
  const todayUtc = referenceDate.toISOString().split('T')[0];
  if (!candidateDate || !ISO_DATE_REGEX.test(candidateDate.trim())) {
    return getDefaultGibsObservationDate(referenceDate);
  }
  const normalized = candidateDate.trim();
  const parsed = new Date(`${normalized}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().split('T')[0] !== normalized) {
    return getDefaultGibsObservationDate(referenceDate);
  }
  return normalized > todayUtc ? todayUtc : normalized;
}

const VIIRS_SNPP_TRUECOLOR_LAYER = 'VIIRS_SNPP_CorrectedReflectance_TrueColor';
const VIIRS_NOAA20_TRUECOLOR_LAYER = 'VIIRS_NOAA20_CorrectedReflectance_TrueColor';
const MODIS_TERRA_TRUECOLOR_LAYER = 'MODIS_Terra_CorrectedReflectance_TrueColor';
const VIIRS_CITY_LIGHTS_LAYER = 'VIIRS_CityLights_2012';
const MODIS_THERMAL_ANOMALIES_LAYER = 'MODIS_Terra_Thermal_Anomalies_All';

const TRUECOLOR_LAYERS = new Set([
  MODIS_TERRA_TRUECOLOR_LAYER,
  VIIRS_NOAA20_TRUECOLOR_LAYER,
  VIIRS_SNPP_TRUECOLOR_LAYER,
]);

const VIIRS_SNPP_START_DATE = '2015-11-24';
const VIIRS_SNPP_END_DATE = '2026-11-02';
const VIIRS_NOAA20_START_DATE = '2018-01-05';

// Documented single-day gaps in NASA GIBS VIIRS_NOAA20_CorrectedReflectance_TrueColor
const VIIRS_NOAA20_GAP_DATES = new Set([
  '2018-02-22',
  '2018-02-23',
  '2018-03-13',
  '2020-01-01',
  '2022-01-13',
]);

/**
 * Checks whether a NASA GIBS layer identifier belongs to the daily TrueColor reflectance family.
 */
export function isTrueColorGibsLayer(wmtsLayerName?: string): boolean {
  return Boolean(wmtsLayerName && TRUECOLOR_LAYERS.has(wmtsLayerName.trim()));
}

/**
 * Checks whether a NASA GIBS layer renders an opaque full-earth raster that should
 * composite directly over the global Blue Marble base at orbital/regional altitudes.
 * VIIRS City Lights uses nocturnal luminance-to-alpha extraction so unlit oceans
 * and dark land stay transparent and never cover OpenStreetMap cartography.
 */
export function isOpaqueEarthSatelliteGibsLayer(wmtsLayerName?: string): boolean {
  return isTrueColorGibsLayer(wmtsLayerName);
}

/**
 * Returns factual spatial/temporal resolution characteristics and scale-oversampling status
 * for NASA GIBS products so close-up views never misrepresent global coarse imagery as local detail.
 */
export function getGibsLayerResolutionInfo(
  layer: Partial<GeographicLayer>,
  observationDate?: string,
  cameraAltitudeMeters?: number
): GibsLayerResolutionInfo | null {
  if (!layer || layer.provider !== 'nasa-gibs' || !layer.wmtsLayerName) {
    return null;
  }
  const layerName = layer.wmtsLayerName.trim();

  if (isTrueColorGibsLayer(layerName)) {
    const sensor = getResolvedTrueColorSensorInfo(layerName, observationDate);
    const recommendedMinAltitudeMeters = 240000; // Safe full-clarity floor >= 240 km (above 220 km fade boundary)
    const isBeyondNativeScale =
      typeof cameraAltitudeMeters === 'number' &&
      Number.isFinite(cameraAltitudeMeters) &&
      cameraAltitudeMeters < recommendedMinAltitudeMeters;

    return {
      nativeResolutionMeters: 250,
      recommendedMinAltitudeMeters,
      isStaticComposite: false,
      isBeyondNativeScale,
      resolutionSummary: `Native ~250 m/px (${sensor.sensorLabel} daily orbital mosaic)`,
      scaleLimitNotice: isBeyondNativeScale
        ? `Adaptive zoom floor >= 240 km (~250 m/px native ${sensor.sensorLabel})`
        : undefined,
    };
  }

  if (layerName === VIIRS_CITY_LIGHTS_LAYER) {
    const recommendedMinAltitudeMeters = 450000; // Safe full-clarity floor >= 450 km (above 420 km fade boundary)
    const isBeyondNativeScale =
      typeof cameraAltitudeMeters === 'number' &&
      Number.isFinite(cameraAltitudeMeters) &&
      cameraAltitudeMeters < recommendedMinAltitudeMeters;

    return {
      nativeResolutionMeters: 500,
      recommendedMinAltitudeMeters,
      isStaticComposite: true,
      isBeyondNativeScale,
      resolutionSummary: 'Static 2012 composite (~500 m/px, Level 8 max)',
      scaleLimitNotice: isBeyondNativeScale
        ? 'Adaptive zoom floor >= 450 km (~500 m/px Level 8 ceiling)'
        : undefined,
      alternativeSourceNote:
        'Evaluated GIBS alternative: VIIRS_Black_Marble (2016 lossless PNG, also capped at ~500 m/px)',
    };
  }

  if (layerName === MODIS_THERMAL_ANOMALIES_LAYER) {
    return {
      nativeResolutionMeters: 1000,
      recommendedMinAltitudeMeters: 0,
      isStaticComposite: false,
      isBeyondNativeScale: false,
      resolutionSummary: '1 km vector hotspots rendered crisply via EPSG:4326 WMS (L0–L11)',
    };
  }

  return null;
}

/**
 * Extracts real RGBA transparency from VIIRS_CityLights_2012 tiles in-browser:
 * NASA GIBS serves City Lights as opaque JPEG where unlit Atlantic/Pacific oceans
 * and dark unlit terrain are painted dark navy-blue (RGB ~ 0..15, 1..25, 25..58).
 * Converting dark/cool unlit pixels to alpha=0 and smoothly ramping luminous warm
 * city cores ensures night illumination overlays crisply over OSM and Blue Marble
 * without hiding borders, oceans, or base geography.
 */
export function applyNocturnalLuminanceAlpha(
  provider: Cesium.WebMapTileServiceImageryProvider
): Cesium.WebMapTileServiceImageryProvider {
  const originalRequestImage = provider.requestImage.bind(provider);

  try {
    Object.defineProperty(provider, 'hasAlphaChannel', {
      get: () => true,
      configurable: true,
    });
  } catch {
    // Fallback if non-configurable in a mock environment
  }

  provider.requestImage = (
    x: number,
    y: number,
    level: number,
    request?: Cesium.Request
  ) => {
    const promise = originalRequestImage(x, y, level, request);
    if (!promise || typeof document === 'undefined') {
      return promise;
    }

    return promise.then(async (img) => {
      if (!img) return img;
      try {
        const w =
          (img as HTMLImageElement).naturalWidth ||
          (img as { width?: number }).width ||
          256;
        const h =
          (img as HTMLImageElement).naturalHeight ||
          (img as { height?: number }).height ||
          256;
        if (!w || !h) return img;

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return img;

        ctx.drawImage(img as CanvasImageSource, 0, 0, w, h);
        const imageData = ctx.getImageData(0, 0, w, h);
        const data = imageData.data;

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];

          // Warm perceptual intensity isolates anthropogenic yellow/orange/white lights
          // while rejecting dark navy oceans (B > R, low R/G) and unlit land.
          const warmLum = 0.55 * r + 0.35 * g + 0.1 * b;
          const isUnlitNavy = b > r + 14 && r < 24 && g < 34;

          if (isUnlitNavy || warmLum <= 22) {
            data[i + 3] = 0;
          } else if (warmLum < 84) {
            const norm = (warmLum - 22) / 62;
            const alpha = Math.round(Math.pow(norm, 0.85) * 255);
            data[i + 3] = alpha;
            // Boost golden glow slightly so semi-transparent fringes avoid dark haloing
            data[i] = Math.min(255, Math.round(r * 1.18));
            data[i + 1] = Math.min(255, Math.round(g * 1.14));
            data[i + 2] = Math.min(255, Math.round(b * 1.05));
          } else {
            data[i + 3] = 255;
          }
        }

        ctx.putImageData(imageData, 0, 0);

        if (typeof ImageBitmap !== 'undefined' && img instanceof ImageBitmap && typeof createImageBitmap === 'function') {
          return await createImageBitmap(canvas);
        }
        return canvas;
      } catch {
        return img;
      }
    });
  };

  return provider;
}

/**
 * Creates the GEBCO Global Ocean Bathymetry & Terrain WMS provider (EPSG:4326, [-90, +90]).
 */
export function createGebcoBathymetryProvider(
  onError?: (error: unknown) => void
): Cesium.WebMapServiceImageryProvider {
  const tilingScheme = new Cesium.GeographicTilingScheme();
  const provider = new Cesium.WebMapServiceImageryProvider({
    url: GEBCO_WMS_URL,
    layers: GEBCO_BATHYMETRY_LAYER,
    srs: 'EPSG:4326',
    tilingScheme,
    rectangle: Cesium.Rectangle.MAX_VALUE,
    tileWidth: 512,
    tileHeight: 512,
    minimumLevel: 0,
    maximumLevel: 8,
    enablePickFeatures: false,
    parameters: {
      service: 'WMS',
      version: '1.1.1',
      format: 'image/png',
      transparent: 'false',
    },
    credit: new Cesium.Credit('GEBCO Compilation Group / BODC / NOAA', true),
  });

  attachRetryableGibsErrorListener(provider, 'GEBCO Bathymetry', onError);
  return provider;
}

/**
 * Resolves the effective NASA GIBS layer identifier for TrueColor mosaics.
 *
 * Terra/MODIS has a 2,330 km swath width that leaves 14-15 unscanned diagonal
 * inter-orbit wedges ("tiger-claw" black gaps) across |lat| < 28 deg in daily
 * opaque JPEG mosaics. When an observation date is covered by NASA GIBS
 * VIIRS Corrected Reflectance TrueColor (3,040 km swath width with overlapping
 * equatorial orbits), selects VIIRS NOAA-20 (or Suomi NPP for 2015-2018 and
 * NOAA-20 single-day archive gaps) to deliver continuous gap-free daily imagery
 * while preserving MODIS Terra for 2000-2015 historical timeline dates.
 */
export function resolveTrueColorGibsLayer(
  requestedLayerName: string,
  observationDate?: string
): string {
  if (requestedLayerName !== MODIS_TERRA_TRUECOLOR_LAYER) {
    return requestedLayerName;
  }

  const date = normalizeGibsObservationDate(observationDate);

  if (date >= VIIRS_NOAA20_START_DATE && !VIIRS_NOAA20_GAP_DATES.has(date)) {
    return VIIRS_NOAA20_TRUECOLOR_LAYER;
  }

  if (date >= VIIRS_SNPP_START_DATE && date <= VIIRS_SNPP_END_DATE) {
    return VIIRS_SNPP_TRUECOLOR_LAYER;
  }

  return MODIS_TERRA_TRUECOLOR_LAYER;
}

/**
 * Returns accurate sensor display metadata matching the actual NASA GIBS product
 * rendered for the given observation date, ensuring VIIRS imagery is never
 * mislabeled as MODIS Terra.
 */
export function getResolvedTrueColorSensorInfo(
  requestedLayerName: string,
  observationDate?: string
): GibsResolvedSensorInfo {
  const effectiveLayer = resolveTrueColorGibsLayer(requestedLayerName, observationDate);

  if (effectiveLayer === VIIRS_NOAA20_TRUECOLOR_LAYER) {
    return {
      wmtsLayerName: effectiveLayer,
      sensorLabel: 'VIIRS NOAA-20',
      displayName: 'NASA GIBS VIIRS NOAA-20 Corrected Reflectance',
      description:
        'Natural color daily satellite mosaic from NASA/NOAA JPSS-1 (NOAA-20) VIIRS (3,040 km gap-free equatorial swath).',
      attribution: 'NASA EOSDIS GIBS · VIIRS NOAA-20 (True Color)',
    };
  }

  if (effectiveLayer === VIIRS_SNPP_TRUECOLOR_LAYER) {
    return {
      wmtsLayerName: effectiveLayer,
      sensorLabel: 'VIIRS Suomi NPP',
      displayName: 'NASA GIBS VIIRS Suomi NPP Corrected Reflectance',
      description:
        'Natural color daily satellite mosaic from NASA/NOAA Suomi NPP VIIRS (3,040 km gap-free equatorial swath).',
      attribution: 'NASA EOSDIS GIBS · VIIRS Suomi NPP (True Color)',
    };
  }

  return {
    wmtsLayerName: effectiveLayer,
    sensorLabel: 'MODIS Terra',
    displayName: 'NASA GIBS MODIS Terra Corrected Reflectance',
    description:
      'Natural color daily satellite mosaic from NASA EOSDIS Terra MODIS spacecraft (historical archive).',
    attribution: 'NASA EOSDIS GIBS · MODIS Terra (True Color)',
  };
}

/**
 * Validates NASA GIBS layer configuration for EPSG:3857 WMTS and EPSG:4326 WMS rendering.
 */
export function validateGibsConfig(layer: Partial<GeographicLayer>): GibsProviderValidation {
  if (!layer) {
    return { valid: false, error: 'Layer configuration is null or undefined.' };
  }

  const wmtsLayerName = layer.wmtsLayerName?.trim();
  if (!wmtsLayerName) {
    return { valid: false, error: 'Missing required WMTS layer identifier (wmtsLayerName).' };
  }

  const format = layer.format || 'image/jpeg';
  if (!['image/jpeg', 'image/png'].includes(format)) {
    return {
      valid: false,
      error: `Unsupported image format '${format}'. NASA GIBS requires image/jpeg or image/png.`,
    };
  }

  // Thermal anomalies vector WMTS ('2km') is served cleanly as transparent PNG via GIBS EPSG:4326 WMS.
  if (wmtsLayerName === MODIS_THERMAL_ANOMALIES_LAYER && layer.tileMatrixSet === '2km') {
    const maxLevel =
      typeof layer.maxLevel === 'number' && layer.maxLevel >= 0 ? Math.min(layer.maxLevel, 7) : 7;
    return {
      valid: true,
      normalizedLayerName: wmtsLayerName,
      tileMatrixSet: '2km',
      format,
      maxLevel,
    };
  }

  const tileMatrixSet = layer.tileMatrixSet || 'GoogleMapsCompatible_Level9';
  const matrixMaxLevel = GIBS_EPSG3857_TILE_MATRIX_MAX_LEVELS[tileMatrixSet];

  if (matrixMaxLevel === undefined) {
    return {
      valid: false,
      error: `Invalid TileMatrixSet '${tileMatrixSet}' for EPSG:3857. Must be one of: ${Object.keys(
        GIBS_EPSG3857_TILE_MATRIX_MAX_LEVELS
      ).join(', ')}`,
    };
  }

  const requestedMaxLevel =
    typeof layer.maxLevel === 'number' && layer.maxLevel >= 0 ? layer.maxLevel : matrixMaxLevel;
  const maxLevel = Math.min(requestedMaxLevel, matrixMaxLevel);

  return {
    valid: true,
    normalizedLayerName: wmtsLayerName,
    tileMatrixSet,
    format,
    maxLevel,
  };
}

export interface GibsProviderOptions {
  layer: GeographicLayer;
  selectedDate?: string;
  onError?: (error: unknown) => void;
}

/**
 * Creates the permanent full-sphere [-180, +180] x [-90, +90] NASA GIBS
 * BlueMarble_NextGeneration global reference imagery provider (EPSG:4326 WMS,
 * GeographicTilingScheme) using 512x512 progressive tiles up to Level 7 (~305 m/px,
 * covering full 500 m native product resolution with 4x fewer HTTP requests).
 */
export function createBlueMarbleBaseProvider(
  onError?: (error: unknown) => void
): Cesium.WebMapServiceImageryProvider {
  const tilingScheme = new Cesium.GeographicTilingScheme();
  const provider = new Cesium.WebMapServiceImageryProvider({
    url: NASA_GIBS_EPSG4326_WMS_URL,
    layers: GIBS_BLUE_MARBLE_BASE_LAYER,
    srs: 'EPSG:4326',
    tilingScheme,
    rectangle: Cesium.Rectangle.MAX_VALUE,
    tileWidth: 512,
    tileHeight: 512,
    minimumLevel: 0,
    maximumLevel: 7,
    enablePickFeatures: false,
    parameters: {
      service: 'WMS',
      version: '1.1.1',
      format: 'image/jpeg',
      transparent: 'false',
    },
    credit: new Cesium.Credit('NASA Blue Marble Next Generation (GIBS)', true),
  });

  attachRetryableGibsErrorListener(provider, 'Blue Marble base', onError);
  return provider;
}

export const createGibsPolarBackingProvider = createBlueMarbleBaseProvider;

/**
 * Creates a Cesium ImageryProvider for NASA GIBS layers:
 * - Daily TrueColor & Thermal Anomalies use NASA GIBS EPSG:4326 WMS with GeographicTilingScheme
 *   ([-180, +180] x [-90, +90]) and 512x512 progressive tiles:
 *     - TrueColor maxLevel 8 at 512x512 yields ~152.9 m/px (identical ground pixel density to
 *       256x256 @ L9, exceeding 250 m native VIIRS/MODIS resolution while reducing CGI requests 4x).
 *     - Thermal Anomalies maxLevel 6 at 512x512 yields ~611 m/px (exceeding 2 km native product).
 * - Static EPSG:3857 WMTS layers (such as VIIRS_CityLights_2012, ~500 m/px Level 8 ceiling)
 *   use KVP wmts.cgi with Cesium.WebMercatorTilingScheme.
 */
export function createGibsImageryProvider(
  options: GibsProviderOptions
): Cesium.WebMapServiceImageryProvider | Cesium.WebMapTileServiceImageryProvider | null {
  const { layer, selectedDate, onError } = options;
  const validation = validateGibsConfig(layer);

  if (
    !validation.valid ||
    !validation.normalizedLayerName ||
    !validation.tileMatrixSet ||
    !validation.format
  ) {
    if (onError) onError(new Error(validation.error));
    console.warn('[NASA GIBS] Validation failed:', validation.error);
    return null;
  }

  try {
    const maxLvl = validation.maxLevel ?? 8;

    // 1. Daily TrueColor & Thermal Anomalies -> EPSG:4326 WMS covering [-90, +90] poles
    if (
      isTrueColorGibsLayer(validation.normalizedLayerName) ||
      validation.normalizedLayerName === MODIS_THERMAL_ANOMALIES_LAYER
    ) {
      const normalizedDate = normalizeGibsObservationDate(selectedDate || layer.currentTime);
      const isThermal = validation.normalizedLayerName === MODIS_THERMAL_ANOMALIES_LAYER;
      const sensorInfo = isThermal
        ? null
        : getResolvedTrueColorSensorInfo(validation.normalizedLayerName, normalizedDate);
      const resolvedLayerName = isThermal
        ? MODIS_THERMAL_ANOMALIES_LAYER
        : sensorInfo!.wmtsLayerName;

      // With 512x512 tiles in GeographicTilingScheme:
      // - TrueColor maxLevel 8 = ~152.9 m/px (exceeds 250 m native VIIRS/MODIS resolution)
      // - Thermal Anomalies is rendered server-side from vector detections, staying razor-sharp up to Level 11
      const wmsMaxLevel = isThermal ? 11 : Math.min(maxLvl, 8);

      const tilingScheme = new Cesium.GeographicTilingScheme();
      const provider = new Cesium.WebMapServiceImageryProvider({
        url: NASA_GIBS_EPSG4326_WMS_URL,
        layers: resolvedLayerName,
        srs: 'EPSG:4326',
        tilingScheme,
        rectangle: Cesium.Rectangle.MAX_VALUE,
        tileWidth: 512,
        tileHeight: 512,
        minimumLevel: 0,
        maximumLevel: wmsMaxLevel,
        enablePickFeatures: false,
        parameters: {
          service: 'WMS',
          version: '1.1.1',
          format: validation.format,
          transparent: isThermal ? 'true' : 'false',
          time: normalizedDate,
        },
        credit: new Cesium.Credit(
          sensorInfo?.attribution || layer.attribution || 'NASA EOSDIS GIBS',
          true
        ),
      });

      attachRetryableGibsErrorListener(provider, 'WMS', onError);
      return provider;
    }

    // 2. Static EPSG:3857 WMTS layers (e.g. VIIRS_CityLights_2012)
    const tileMatrixLabels = Array.from({ length: maxLvl + 1 }, (_, i) => String(i));
    const tilingScheme = new Cesium.WebMercatorTilingScheme();

    const dimensions: Record<string, string> = {};
    if (layer.timeSupported) {
      dimensions.TIME = normalizeGibsObservationDate(selectedDate || layer.currentTime);
    }

    const provider = new Cesium.WebMapTileServiceImageryProvider({
      url: NASA_GIBS_EPSG3857_WMTS_URL,
      layer: validation.normalizedLayerName,
      style: 'default',
      format: validation.format,
      tileMatrixSetID: validation.tileMatrixSet,
      tileMatrixLabels,
      tileWidth: 256,
      tileHeight: 256,
      minimumLevel: 0,
      maximumLevel: maxLvl,
      tilingScheme,
      rectangle: tilingScheme.rectangle,
      enablePickFeatures: false,
      credit: new Cesium.Credit(layer.attribution || 'NASA EOSDIS GIBS', true),
      dimensions: Object.keys(dimensions).length > 0 ? dimensions : undefined,
    });

    if (validation.normalizedLayerName === VIIRS_CITY_LIGHTS_LAYER) {
      applyNocturnalLuminanceAlpha(provider);
    }

    attachRetryableGibsErrorListener(provider, 'WMTS', onError);
    return provider;
  } catch (err) {
    console.error('[NASA GIBS] Failed to instantiate GIBS imagery provider:', err);
    if (onError) onError(err);
    return null;
  }
}
