/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GeographicLayer } from '@/types/layers';
import { getGibsLayerResolutionInfo, isTrueColorGibsLayer } from './gibsImageryService';

export type ImageryScaleTier = 'global' | 'regional' | 'urban';

export type LayerContentType =
  | 'cartography'
  | 'base_raster'
  | 'satellite_raster'
  | 'nocturnal_raster'
  | 'vector_thermal_overlay'
  | 'bathymetry_raster';

export type LayerHideBehavior =
  | 'never_hide'
  | 'fade_to_hidden'
  | 'fade_to_subtle_context';

export type LayerVisibilityState =
  | 'active'
  | 'transitioning'
  | 'hidden_by_scale'
  | 'attenuated_by_scale'
  | 'network_fallback'
  | 'disabled';

export interface LayerScalePolicyConfig {
  layerId: string;
  contentType: LayerContentType;
  nativeResolutionMeters: number;
  nativeResolutionLabel: string;
  /** Minimum altitude at which the layer remains visible before fading out completely. */
  minDisplayAltitudeMeters: number;
  /** Safe vertical camera altitude at which the layer renders at full un-attenuated native clarity. */
  safeDisplayAltitudeMeters: number;
  transitionStartAltitudeMeters: number | null;
  transitionEndAltitudeMeters: number | null;
  hideBehavior: LayerHideBehavior;
  /** Restore & adaptation behavior description. */
  restoreCondition: string;
  dependsOnLayers: string[];
  exceptions: string[];
}

export type AtlasModuleId =
  | 'planet'
  | 'satellite'
  | 'weather'
  | 'events'
  | 'oceans'
  | 'space'
  | 'timeline'
  | 'discovery'
  | 'measurements';

export type ModuleScaleNature =
  | 'unrestricted_navigation'
  | 'raster_scale_limited'
  | 'vector_scale_independent'
  | 'hybrid_ocean_bathymetry'
  | 'point_atmospheric_forecast'
  | 'orbital_3d_telemetry';

export interface ModuleScalePolicy {
  moduleId: AtlasModuleId;
  nature: ModuleScaleNature;
  hasAltitudeLimit: boolean;
  minCameraAltitudeMeters: number;
  notes: string;
}

export const BLUE_MARBLE_BASE_LAYER_ID = 'blue-marble-base';

/**
 * Centralized per-layer viewing scale policy registry.
 *
 * Physical basis (Cesium vertical FOV = 60°, ~900px viewport height):
 *   screen GSD ≈ altitude / 780
 *   - 250 m/px TrueColor reaches 1:1 native pixel density near ~195 km -> fade [220 km -> 80 km], safe >= 240 km
 *   - 500 m/px VIIRS City Lights (Level 8 max) reaches 1:1 near ~390 km -> fade [420 km -> 150 km], safe >= 450 km
 *   - ~463 m/px GEBCO Bathymetry (15-arcsec grid) reaches 1:1 near ~360 km -> fade [400 km -> 140 km], safe >= 420 km
 *   - ~500 m/px Blue Marble (Level 7 WMS) yields smoothly to OSM [380 km -> 130 km] when OSM is active,
 *     and preserves full continuous planetary texture when OSM is disabled (no dark #081324 void).
 *   - OpenStreetMap (Level 19) & MODIS Thermal (vector WMS up to L11) remain unrestricted down to 0 m.
 */
export const LAYER_SCALE_POLICIES: Record<string, LayerScalePolicyConfig> = {
  'osm-standard': {
    layerId: 'osm-standard',
    contentType: 'cartography',
    nativeResolutionMeters: 0.3,
    nativeResolutionLabel: 'OpenStreetMap Level 19 (~0.3 m/px)',
    minDisplayAltitudeMeters: 0,
    safeDisplayAltitudeMeters: 0,
    transitionStartAltitudeMeters: null,
    transitionEndAltitudeMeters: null,
    hideBehavior: 'never_hide',
    restoreCondition: 'Always visible when selected by user',
    dependsOnLayers: [],
    exceptions: [
      'Exempt from altitude ceiling restrictions across global, regional, and urban street scales',
      'NASA/GEBCO resolution limits never block OSM when limited layers are disabled',
    ],
  },
  [BLUE_MARBLE_BASE_LAYER_ID]: {
    layerId: BLUE_MARBLE_BASE_LAYER_ID,
    contentType: 'base_raster',
    nativeResolutionMeters: 500,
    nativeResolutionLabel: 'NASA Blue Marble Next Generation (~500 m/px, L7 WMS)',
    minDisplayAltitudeMeters: 130000,
    safeDisplayAltitudeMeters: 0,
    transitionStartAltitudeMeters: 380000,
    transitionEndAltitudeMeters: 130000,
    hideBehavior: 'fade_to_subtle_context',
    restoreCondition:
      'Yields cleanly to OpenStreetMap below 130 km when OSM is active; preserves continuous planetary texture when OSM is disabled',
    dependsOnLayers: [],
    exceptions: [
      'Yields cleanly to OpenStreetMap below 130 km when OSM is active so 500 m pixels never bleed through urban maps',
      'Preserves full continuous global base representation when OSM is disabled so Earth never turns dark or blank',
    ],
  },
  'nasa-gibs-modis-truecolor': {
    layerId: 'nasa-gibs-modis-truecolor',
    contentType: 'satellite_raster',
    nativeResolutionMeters: 250,
    nativeResolutionLabel: 'Daily TrueColor Orbital Mosaic (~250 m/px)',
    minDisplayAltitudeMeters: 80000,
    safeDisplayAltitudeMeters: 240000,
    transitionStartAltitudeMeters: 220000,
    transitionEndAltitudeMeters: 80000,
    hideBehavior: 'fade_to_hidden',
    restoreCondition: 'Camera adapts automatically to >= 240 km on selection and enforces >= 240 km zoom floor while active',
    dependsOnLayers: [],
    exceptions: [
      'Preserves user selection and opacity while active or when transitioning',
      'Removing VIIRS TrueColor immediately restores free urban OpenStreetMap navigation',
    ],
  },
  'nasa-gibs-viirs-night-lights': {
    layerId: 'nasa-gibs-viirs-night-lights',
    contentType: 'nocturnal_raster',
    nativeResolutionMeters: 500,
    nativeResolutionLabel: 'VIIRS City Lights 2012 (~500 m/px, Level 8)',
    minDisplayAltitudeMeters: 150000,
    safeDisplayAltitudeMeters: 450000,
    transitionStartAltitudeMeters: 420000,
    transitionEndAltitudeMeters: 150000,
    hideBehavior: 'fade_to_hidden',
    restoreCondition: 'Camera adapts automatically to >= 450 km on selection and enforces >= 450 km zoom floor while active',
    dependsOnLayers: [],
    exceptions: [
      'Independent 450 km safe altitude / 420 -> 150 km transition distinct from TrueColor',
      'Alpha-extracted transparent oceans preserve OpenStreetMap cartography beneath lit corridors',
    ],
  },
  'nasa-gibs-thermal-anomalies': {
    layerId: 'nasa-gibs-thermal-anomalies',
    contentType: 'vector_thermal_overlay',
    nativeResolutionMeters: 1000,
    nativeResolutionLabel: 'MODIS Thermal Anomalies (Vector PNG L0–L11)',
    minDisplayAltitudeMeters: 0,
    safeDisplayAltitudeMeters: 0,
    transitionStartAltitudeMeters: null,
    transitionEndAltitudeMeters: null,
    hideBehavior: 'never_hide',
    restoreCondition: 'Always visible when selected without restricting camera zoom',
    dependsOnLayers: [],
    exceptions: [
      'Vector wildfire detections never trigger automatic zoom-out or block urban camera zoom',
    ],
  },
  'gebco-bathymetry': {
    layerId: 'gebco-bathymetry',
    contentType: 'bathymetry_raster',
    nativeResolutionMeters: 463,
    nativeResolutionLabel: 'GEBCO_LATEST (~463 m/px, 15 arc-sec grid)',
    minDisplayAltitudeMeters: 140000,
    safeDisplayAltitudeMeters: 420000,
    transitionStartAltitudeMeters: 400000,
    transitionEndAltitudeMeters: 140000,
    hideBehavior: 'fade_to_hidden',
    restoreCondition: 'Camera adapts automatically to >= 420 km on selection while active',
    dependsOnLayers: [],
    exceptions: [
      'Prevents low-resolution ocean depth grid upscaling in coastal zoom',
      'Does not restrict vector Ocean Explorer trench pins when GEBCO raster is disabled',
    ],
  },
};

/**
 * Audited scale policy classification for every ATLAS EARTH functional module.
 * Confirms scale limits apply ONLY to coarse raster imagery layers—never to camera
 * navigation, vector geometries, atmospheric point queries, or 3D orbital tracking.
 */
export const MODULE_SCALE_POLICIES: Record<AtlasModuleId, ModuleScalePolicy> = {
  planet: {
    moduleId: 'planet',
    nature: 'unrestricted_navigation',
    hasAltitudeLimit: false,
    minCameraAltitudeMeters: 0,
    notes: 'Free camera movement across global, regional, and street scales.',
  },
  satellite: {
    moduleId: 'satellite',
    nature: 'raster_scale_limited',
    hasAltitudeLimit: false,
    minCameraAltitudeMeters: 0,
    notes: 'Raster layers apply individual altitude cutoffs (TrueColor < 80 km, City Lights < 150 km); Thermal vector PNG stays active.',
  },
  weather: {
    moduleId: 'weather',
    nature: 'point_atmospheric_forecast',
    hasAltitudeLimit: false,
    minCameraAltitudeMeters: 0,
    notes: 'Open-Meteo point forecasts & city atmospheric cards operate freely down to street scale.',
  },
  events: {
    moduleId: 'events',
    nature: 'vector_scale_independent',
    hasAltitudeLimit: false,
    minCameraAltitudeMeters: 0,
    notes: 'USGS seismic points, EONET polygons, and wildfire/volcano vectors remain visible independently of raster cutoffs.',
  },
  oceans: {
    moduleId: 'oceans',
    nature: 'hybrid_ocean_bathymetry',
    hasAltitudeLimit: false,
    minCameraAltitudeMeters: 0,
    notes: 'Abyssal trench vector markers remain active down to 0 m while optional GEBCO raster fades cleanly below 140 km.',
  },
  space: {
    moduleId: 'space',
    nature: 'orbital_3d_telemetry',
    hasAltitudeLimit: false,
    minCameraAltitudeMeters: 0,
    notes: '3D ISS/CSS/HST orbital tracks and nadir points preserve full visibility without raster limits.',
  },
  timeline: {
    moduleId: 'timeline',
    nature: 'raster_scale_limited',
    hasAltitudeLimit: false,
    minCameraAltitudeMeters: 0,
    notes: 'Historical GIBS mosaics inherit TrueColor 220 km -> 80 km scale ceiling without restricting camera zoom.',
  },
  discovery: {
    moduleId: 'discovery',
    nature: 'vector_scale_independent',
    hasAltitudeLimit: false,
    minCameraAltitudeMeters: 0,
    notes: 'Country/continent borders and Natural Earth feature pins stay crisp at all zoom levels.',
  },
  measurements: {
    moduleId: 'measurements',
    nature: 'vector_scale_independent',
    hasAltitudeLimit: false,
    minCameraAltitudeMeters: 0,
    notes: 'WGS84 geodesic polylines and area polygons work seamlessly from meters to continents.',
  },
};

export interface LayerResolutionDecision {
  layerId: string;
  userEnabled: boolean;
  effectiveShow: boolean;
  effectiveAlpha: number;
  visibilityState: LayerVisibilityState;
  isFallbackActive: boolean;
  isBeyondNativeScale: boolean;
  minDisplayAltitudeMeters: number;
  fallbackReason?: string;
}

export interface ScaleAwareImageryComposition {
  scaleTier: ImageryScaleTier;
  cameraAltitudeMeters: number;
  osmVisible: boolean;
  osmEffectiveAlpha: number;
  blueMarbleDecision: LayerResolutionDecision;
  decisions: Map<string, LayerResolutionDecision>;
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge1 === edge0) return x >= edge1 ? 1 : 0;
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function getLayerScalePolicy(layer: Partial<GeographicLayer> | string): LayerScalePolicyConfig | null {
  if (typeof layer === 'string') {
    return LAYER_SCALE_POLICIES[layer] ?? null;
  }
  if (layer.id && LAYER_SCALE_POLICIES[layer.id]) {
    return LAYER_SCALE_POLICIES[layer.id];
  }
  if (layer.provider === 'bathymetry') {
    return LAYER_SCALE_POLICIES['gebco-bathymetry'];
  }
  if (layer.provider === 'osm') {
    return LAYER_SCALE_POLICIES['osm-standard'];
  }
  if (layer.provider === 'nasa-gibs' && layer.wmtsLayerName) {
    if (isTrueColorGibsLayer(layer.wmtsLayerName)) {
      return LAYER_SCALE_POLICIES['nasa-gibs-modis-truecolor'];
    }
    if (layer.wmtsLayerName === 'VIIRS_CityLights_2012') {
      return LAYER_SCALE_POLICIES['nasa-gibs-viirs-night-lights'];
    }
    if (layer.wmtsLayerName === 'MODIS_Terra_Thermal_Anomalies_All') {
      return LAYER_SCALE_POLICIES['nasa-gibs-thermal-anomalies'];
    }
  }
  return null;
}

/**
 * Classifies camera altitude into global, regional, or urban scale bands.
 */
export function getImageryScaleTier(cameraAltitudeMeters: number): ImageryScaleTier {
  const alt = Number.isFinite(cameraAltitudeMeters) ? Math.max(0, cameraAltitudeMeters) : 20000000;
  if (alt >= 2500000) return 'global';
  if (alt >= 220000) return 'regional';
  return 'urban';
}

export interface ComputeCompositionOptions {
  layers: GeographicLayer[];
  cameraAltitudeMeters?: number;
  selectedDate?: string;
  failedLayerIds?: ReadonlySet<string>;
}

/**
 * Evaluates independent scale-limit rules for OpenStreetMap, Blue Marble base imagery,
 * NASA GIBS (TrueColor, VIIRS City Lights, MODIS Thermal Anomalies), and GEBCO Bathymetry.
 *
 * Core rule: limit only the raster layer exceeding its native detail threshold —
 * NEVER restrict camera navigation, OpenStreetMap zoom, or vector/event modules.
 */
export function computeScaleAwareImageryComposition(
  options: ComputeCompositionOptions
): ScaleAwareImageryComposition {
  const {
    layers,
    cameraAltitudeMeters = 20000000,
    selectedDate,
    failedLayerIds,
  } = options;

  const alt = Number.isFinite(cameraAltitudeMeters) ? Math.max(0, cameraAltitudeMeters) : 20000000;
  const scaleTier = getImageryScaleTier(alt);
  const osmLayer = layers.find((l) => l.id === 'osm-standard');
  const isOsmEnabled = Boolean(osmLayer?.enabled);
  const osmUserAlpha = osmLayer?.opacity ?? 0.9;

  const decisions = new Map<string, LayerResolutionDecision>();

  let activeHealthyTrueColorFactor = 0;

  for (const layer of layers) {
    if (layer.id === 'osm-standard') continue;

    const policy = getLayerScalePolicy(layer);
    const minDisplayAlt = policy?.minDisplayAltitudeMeters ?? 0;

    if (!layer.enabled) {
      decisions.set(layer.id, {
        layerId: layer.id,
        userEnabled: false,
        effectiveShow: false,
        effectiveAlpha: 0,
        visibilityState: 'disabled',
        isFallbackActive: false,
        isBeyondNativeScale: false,
        minDisplayAltitudeMeters: minDisplayAlt,
      });
      continue;
    }

    const isFailed = Boolean(failedLayerIds?.has(layer.id));
    if (isFailed) {
      decisions.set(layer.id, {
        layerId: layer.id,
        userEnabled: true,
        effectiveShow: false,
        effectiveAlpha: 0,
        visibilityState: 'network_fallback',
        isFallbackActive: true,
        isBeyondNativeScale: false,
        minDisplayAltitudeMeters: minDisplayAlt,
        fallbackReason: 'Fallback ativo após falha de rede nos tiles — camada base preservada',
      });
      continue;
    }

    const resolutionInfo = getGibsLayerResolutionInfo(layer, selectedDate, alt);
    const isBeyondNativeScale = Boolean(
      resolutionInfo?.isBeyondNativeScale ||
        (policy?.transitionStartAltitudeMeters && alt < policy.transitionStartAltitudeMeters)
    );

    if (
      policy &&
      policy.hideBehavior !== 'never_hide' &&
      policy.transitionStartAltitudeMeters !== null &&
      policy.transitionEndAltitudeMeters !== null &&
      alt < policy.transitionStartAltitudeMeters
    ) {
      const weight = smoothstep(
        policy.transitionEndAltitudeMeters,
        policy.transitionStartAltitudeMeters,
        alt
      );
      const effectiveAlpha = clamp01(layer.opacity * weight);
      const effectiveShow = effectiveAlpha > 0.015;
      const isHiddenByScale = !effectiveShow;
      const isFallbackActive = weight < 0.99;

      if (isTrueColorGibsLayer(layer.wmtsLayerName) && effectiveShow) {
        activeHealthyTrueColorFactor = Math.max(activeHealthyTrueColorFactor, weight);
      }

      const minKm = Math.round(policy.minDisplayAltitudeMeters / 1000);
      decisions.set(layer.id, {
        layerId: layer.id,
        userEnabled: true,
        effectiveShow,
        effectiveAlpha: isHiddenByScale ? 0 : effectiveAlpha,
        visibilityState: isHiddenByScale ? 'hidden_by_scale' : 'transitioning',
        isFallbackActive,
        isBeyondNativeScale: true,
        minDisplayAltitudeMeters: minDisplayAlt,
        fallbackReason: isHiddenByScale
          ? `Selecionada · Oculta abaixo de ${minKm} km (~${policy.nativeResolutionMeters} m/px)`
          : `Em transição suave acima de ${minKm} km`,
      });
      continue;
    }

    if (isTrueColorGibsLayer(layer.wmtsLayerName)) {
      activeHealthyTrueColorFactor = 1;
    }

    decisions.set(layer.id, {
      layerId: layer.id,
      userEnabled: true,
      effectiveShow: true,
      effectiveAlpha: clamp01(layer.opacity),
      visibilityState: 'active',
      isFallbackActive: false,
      isBeyondNativeScale,
      minDisplayAltitudeMeters: minDisplayAlt,
    });
  }

  // OpenStreetMap visibility & smooth reveal:
  // - Never capped by any altitude ceiling
  // - Suppressed only while full-opacity TrueColor satellite mosaic covers the globe (>= 220 km)
  // - Always visible beneath VIIRS City Lights, MODIS Thermal, GEBCO, and during urban TrueColor fade-out
  let osmVisible = isOsmEnabled;
  let osmEffectiveAlpha = isOsmEnabled ? osmUserAlpha : 0;

  if (isOsmEnabled && activeHealthyTrueColorFactor > 0) {
    const revealFactor = clamp01(1 - activeHealthyTrueColorFactor);
    if (revealFactor <= 0.015) {
      osmVisible = false;
      osmEffectiveAlpha = 0;
    } else {
      osmVisible = true;
      osmEffectiveAlpha = clamp01(osmUserAlpha * Math.min(1, revealFactor * 1.35));
    }
  }

  decisions.set('osm-standard', {
    layerId: 'osm-standard',
    userEnabled: isOsmEnabled,
    effectiveShow: osmVisible,
    effectiveAlpha: osmEffectiveAlpha,
    visibilityState: isOsmEnabled ? 'active' : 'disabled',
    isFallbackActive: false,
    isBeyondNativeScale: false,
    minDisplayAltitudeMeters: 0,
  });

  // Permanent Blue Marble Next Generation base policy (~500 m/px native):
  // - Full opacity globally & regionally (>= 380 km) as Earth's continuous [-90, +90] reference
  // - When OSM is enabled and visible below 380 km, smoothly yields to crisp OSM (< 130 km -> 0)
  // - When OSM is disabled, preserves full continuous planetary base representation (alpha = 1.0)
  //   so the globe never turns dark or loses surface continuity
  const bmPolicy = LAYER_SCALE_POLICIES[BLUE_MARBLE_BASE_LAYER_ID];
  const bmStart = bmPolicy.transitionStartAltitudeMeters ?? 380000;
  const bmEnd = bmPolicy.transitionEndAltitudeMeters ?? 130000;

  let blueMarbleDecision: LayerResolutionDecision;
  if (alt >= bmStart || !osmVisible) {
    blueMarbleDecision = {
      layerId: BLUE_MARBLE_BASE_LAYER_ID,
      userEnabled: true,
      effectiveShow: true,
      effectiveAlpha: 1.0,
      visibilityState: 'active',
      isFallbackActive: false,
      isBeyondNativeScale: alt < bmStart,
      minDisplayAltitudeMeters: bmEnd,
    };
  } else {
    const bmWeight = smoothstep(bmEnd, bmStart, alt);
    const alpha = clamp01(bmWeight);
    const show = alpha > 0.015;
    blueMarbleDecision = {
      layerId: BLUE_MARBLE_BASE_LAYER_ID,
      userEnabled: true,
      effectiveShow: show,
      effectiveAlpha: show ? alpha : 0,
      visibilityState: show ? 'transitioning' : 'hidden_by_scale',
      isFallbackActive: bmWeight < 0.99,
      isBeyondNativeScale: true,
      minDisplayAltitudeMeters: bmEnd,
      fallbackReason: show
        ? 'Transição da base global para cartografia OpenStreetMap'
        : 'Base global oculta em escala urbana (OpenStreetMap ativo)',
    };
  }
  decisions.set(BLUE_MARBLE_BASE_LAYER_ID, blueMarbleDecision);

  return {
    scaleTier,
    cameraAltitudeMeters: alt,
    osmVisible,
    osmEffectiveAlpha,
    blueMarbleDecision,
    decisions,
  };
}

export interface ActiveScaleConstraint {
  hasRestriction: boolean;
  /** Minimum safe vertical camera altitude (meters) across all active limited raster layers (0 when unrestricted). */
  minSafeAltitudeMeters: number;
  /** Governing layer requiring the highest altitude floor, or null when unrestricted. */
  governingLayerId: string | null;
  governingLayerName: string | null;
  /** Ordered list of active limited layer IDs enforcing an altitude constraint. */
  restrictedLayerIds: string[];
}

/**
 * Evaluates the strictest active altitude constraint across currently selected raster layers.
 * OpenStreetMap, MODIS Thermal vectors, and disabled layers never impose altitude limits.
 */
export function computeActiveScaleConstraint(layers: GeographicLayer[]): ActiveScaleConstraint {
  let minSafeAltitudeMeters = 0;
  let governingLayerId: string | null = null;
  let governingLayerName: string | null = null;
  const restrictedLayerIds: string[] = [];

  for (const layer of layers) {
    if (!layer.enabled || layer.id === 'osm-standard') continue;
    const policy = getLayerScalePolicy(layer);
    if (!policy || policy.hideBehavior === 'never_hide' || policy.safeDisplayAltitudeMeters <= 0) {
      continue;
    }

    restrictedLayerIds.push(layer.id);
    if (policy.safeDisplayAltitudeMeters > minSafeAltitudeMeters) {
      minSafeAltitudeMeters = policy.safeDisplayAltitudeMeters;
      governingLayerId = layer.id;
      governingLayerName = layer.name;
    }
  }

  return {
    hasRestriction: minSafeAltitudeMeters > 0,
    minSafeAltitudeMeters,
    governingLayerId,
    governingLayerName,
    restrictedLayerIds,
  };
}

/**
 * Converts a desired vertical altitude above the ellipsoid into the corresponding
 * Cesium HeadingPitchRange slant range so oblique camera pitches (e.g. -60°)
 * still reach at least `targetVerticalAltitudeMeters` vertically.
 */
export function computeSlantRangeForAltitude(
  targetVerticalAltitudeMeters: number,
  pitchDegrees: number = -90
): number {
  const safeAlt = Number.isFinite(targetVerticalAltitudeMeters)
    ? Math.max(0, targetVerticalAltitudeMeters)
    : 0;
  if (safeAlt === 0) return 0;

  const absPitch = Number.isFinite(pitchDegrees)
    ? Math.min(90, Math.max(35, Math.abs(pitchDegrees)))
    : 90;
  const sinPitch = Math.sin((absPitch * Math.PI) / 180);
  return Math.round(safeAlt / Math.max(0.55, sinPitch));
}

export interface AdaptiveCameraState {
  latitude: number;
  longitude: number;
  altitude: number;
  heading: number;
  pitch: number;
}

export interface AdaptiveLayerCameraOptions {
  layers: GeographicLayer[];
  previousRestrictedLayerIds: readonly string[];
  currentCamera: AdaptiveCameraState;
  focalCenter?: { latitude: number; longitude: number } | null;
  selectedMarker?: { latitude: number; longitude: number } | null;
}

export interface AdaptiveLayerCameraResult {
  shouldAdapt: boolean;
  nextRestrictedLayerIds: string[];
  constraint: ActiveScaleConstraint;
  flyToCommand?: {
    latitude: number;
    longitude: number;
    altitude: number; // Slant range for Cesium flyToBoundingSphere
    targetVerticalAltitudeMeters: number;
    heading: number;
    pitch: number;
    duration: number;
    governingLayerId: string;
  };
}

/**
 * Determines whether newly selecting one or more scale-limited raster layers requires
 * smoothly adapting the camera upward to a safe crisp display altitude while preserving
 * the observed geographic coordinates, heading, and pitch.
 */
export function computeAdaptiveLayerCameraCommand(
  options: AdaptiveLayerCameraOptions
): AdaptiveLayerCameraResult {
  const { layers, previousRestrictedLayerIds, currentCamera, focalCenter, selectedMarker } = options;
  const constraint = computeActiveScaleConstraint(layers);
  const nextRestrictedLayerIds = constraint.restrictedLayerIds;

  if (!constraint.hasRestriction || !constraint.governingLayerId) {
    return {
      shouldAdapt: false,
      nextRestrictedLayerIds,
      constraint,
    };
  }

  const prevSet = new Set(previousRestrictedLayerIds);
  const hasNewlyEnabledRestrictedLayer = nextRestrictedLayerIds.some((id) => !prevSet.has(id));

  const currentAlt = Number.isFinite(currentCamera.altitude) ? Math.max(0, currentCamera.altitude) : 0;
  // Trigger smooth adaptation only when a restricted layer is newly enabled and camera sits below 98.5% of safe altitude
  if (!hasNewlyEnabledRestrictedLayer || currentAlt >= constraint.minSafeAltitudeMeters * 0.985) {
    return {
      shouldAdapt: false,
      nextRestrictedLayerIds,
      constraint,
    };
  }

  const targetCoords =
    focalCenter && Number.isFinite(focalCenter.latitude) && Number.isFinite(focalCenter.longitude)
      ? focalCenter
      : selectedMarker &&
        Number.isFinite(selectedMarker.latitude) &&
        Number.isFinite(selectedMarker.longitude)
      ? selectedMarker
      : { latitude: currentCamera.latitude, longitude: currentCamera.longitude };

  const lat = Math.max(-90, Math.min(90, Number.isFinite(targetCoords.latitude) ? targetCoords.latitude : 0));
  const lon = Math.max(-180, Math.min(180, Number.isFinite(targetCoords.longitude) ? targetCoords.longitude : 0));
  const heading = Number.isFinite(currentCamera.heading) ? currentCamera.heading : 0;
  const pitch = Number.isFinite(currentCamera.pitch) ? currentCamera.pitch : -90;
  const slantRange = computeSlantRangeForAltitude(constraint.minSafeAltitudeMeters, pitch);

  return {
    shouldAdapt: true,
    nextRestrictedLayerIds,
    constraint,
    flyToCommand: {
      latitude: lat,
      longitude: lon,
      altitude: slantRange,
      targetVerticalAltitudeMeters: constraint.minSafeAltitudeMeters,
      heading,
      pitch,
      duration: 1.4,
      governingLayerId: constraint.governingLayerId,
    },
  };
}
