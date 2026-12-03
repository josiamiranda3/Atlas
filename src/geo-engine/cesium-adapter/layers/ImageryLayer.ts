import * as Cesium from 'cesium';
import { GeographicLayer } from '@/types/layers';
import {
  createBlueMarbleBaseProvider,
  createGebcoBathymetryProvider,
  createGibsImageryProvider,
  disposeGibsProviderListeners,
  GIBS_BLUE_MARBLE_BASE_LAYER,
  isTrueColorGibsLayer,
  resolveTrueColorGibsLayer,
  TRUECOLOR_NODATA_ALPHA_THRESHOLD,
} from '@/geo-engine/imagery/gibsImageryService';
import {
  computeScaleAwareImageryComposition,
  ScaleAwareImageryComposition,
} from '@/geo-engine/imagery/imageryResolutionPolicy';
import { isViewerAlive } from '../utils/cesiumValidation';

// Exact RGB cartographic boundary colors sampled from tile.openstreetmap.org/2/0/0.png (+85.05 deg N Arctic Ocean)
// and tile.openstreetmap.org/2/0/3.png (-85.05 deg S Antarctic interior) so OpenStreetMap continues cleanly across
// WebMercator's +/-85.051129 deg mathematical boundary without exposing dark Blue Marble ocean as a black polar dot.
const OSM_POLAR_NORTH_DATA_URI =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGNYdfk+AASHAl0vf30xAAAAAElFTkSuQmCC'; // RGB(170, 211, 223) #AAD3DF
const OSM_POLAR_SOUTH_DATA_URI =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP49P4lAAWhAstl7N0JAAAAAElFTkSuQmCC'; // RGB(242, 239, 233) #F2EFE9

export const WEBMERCATOR_MAX_LATITUDE_DEG = Cesium.Math.toDegrees(
  Cesium.WebMercatorProjection.MaximumLatitude
);

const FATAL_TILE_ERROR_FALLBACK_THRESHOLD = 6;

/**
 * Creates the default OpenStreetMap base imagery provider with transient tile retry recovery.
 */
export function createBaseOsmImageryProvider(): Cesium.UrlTemplateImageryProvider {
  const provider = new Cesium.UrlTemplateImageryProvider({
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    subdomains: ['a', 'b', 'c'],
    maximumLevel: 19,
    credit: new Cesium.Credit('© OpenStreetMap contributors', true),
  });

  provider.errorEvent.addEventListener((tileProviderError: Cesium.TileProviderError) => {
    if (
      tileProviderError &&
      typeof tileProviderError.timesRetried === 'number' &&
      tileProviderError.timesRetried < 2
    ) {
      tileProviderError.retry = true;
    }
  });

  return provider;
}

/**
 * Creates synchronous geographic polar-cap continuity providers strictly bounded to
 * [+85.051129°, +90°] (Arctic Ocean) and [-90°, -85.051129°] (Antarctica) so OpenStreetMap
 * never exhibits a dark/black polar circle beyond WebMercator's latitude projection limit.
 */
export function createOsmPolarCapProviders(): {
  north: Cesium.SingleTileImageryProvider;
  south: Cesium.SingleTileImageryProvider;
} {
  const north = new Cesium.SingleTileImageryProvider({
    url: OSM_POLAR_NORTH_DATA_URI,
    rectangle: Cesium.Rectangle.fromDegrees(-180, WEBMERCATOR_MAX_LATITUDE_DEG, 180, 90),
    tileWidth: 1,
    tileHeight: 1,
    credit: new Cesium.Credit('© OpenStreetMap polar ocean continuity', false),
  });

  const south = new Cesium.SingleTileImageryProvider({
    url: OSM_POLAR_SOUTH_DATA_URI,
    rectangle: Cesium.Rectangle.fromDegrees(-180, -90, 180, -WEBMERCATOR_MAX_LATITUDE_DEG),
    tileWidth: 1,
    tileHeight: 1,
    credit: new Cesium.Credit('© OpenStreetMap polar ice continuity', false),
  });

  return { north, south };
}

interface ActiveOverlayEntry {
  layerId: string;
  providerType: GeographicLayer['provider'];
  cesiumLayer: Cesium.ImageryLayer;
  signature: string;
  priority: number;
}

function getOverlayStackPriority(layer: GeographicLayer): number {
  if (layer.provider === 'bathymetry') return 5; // Bathymetric relief below surface cartography & GIBS
  if (isTrueColorGibsLayer(layer.wmtsLayerName)) return 10; // Scientific reflectance directly over Blue Marble
  if (layer.wmtsLayerName === 'VIIRS_CityLights_2012') return 20; // Transparent-ocean nocturnal glow overlay
  if (layer.wmtsLayerName === 'MODIS_Terra_Thermal_Anomalies_All') return 30; // Vector fire detections on top
  return 25;
}

function isBlueMarbleCesiumLayer(layer: Cesium.ImageryLayer | undefined | null): boolean {
  if (!layer) return false;
  const provider =
    (layer as unknown as { imageryProvider?: { layers?: string }; provider?: { layers?: string } })
      .imageryProvider ?? (layer as unknown as { provider?: { layers?: string } }).provider;
  return provider?.layers === GIBS_BLUE_MARBLE_BASE_LAYER;
}

function isManagedOverlayLayer(layer: GeographicLayer): boolean {
  if (layer.provider === 'nasa-gibs' && Boolean(layer.wmtsLayerName)) {
    return true;
  }
  return layer.provider === 'bathymetry';
}

function applyBilinearFiltering(cesiumLayer: Cesium.ImageryLayer): void {
  if (Cesium.TextureMinificationFilter && Cesium.TextureMagnificationFilter) {
    cesiumLayer.minificationFilter = Cesium.TextureMinificationFilter.LINEAR;
    cesiumLayer.magnificationFilter = Cesium.TextureMagnificationFilter.LINEAR;
  }
}

/**
 * Manages the Cesium Global Imagery V2 stack with scale-aware resolution & fallback:
 *  [0] Permanent NASA Blue Marble Next Generation base (EPSG:4326, [-90, +90])
 *  [1-2] OpenStreetMap polar-cap continuity layers ([+85.05°, +90°] & [-90°, -85.05°])
 *  [3] Independent OpenStreetMap cartography (automatically revealed during urban zoom
 *      fallback when TrueColor exceeds its 250 m/px limit, and always preserved beneath
 *      nocturnal VIIRS City Lights & vector Thermal Anomalies)
 *  [4+] Thematic overlays ordered deterministically:
 *      GEBCO Bathymetry -> TrueColor -> VIIRS City Lights (alpha-extracted) -> MODIS Thermal
 */
export class ImageryLayerManager {
  private readonly viewer: Cesium.Viewer;
  private readonly activeOverlayEntries = new Map<string, ActiveOverlayEntry>();
  private readonly fatalErrorCounts = new Map<string, number>();
  private readonly failedLayerIds = new Set<string>();
  private baseBlueMarbleLayer: Cesium.ImageryLayer | null = null;
  private ownsBlueMarbleLayer = false;
  private osmPolarNorthLayer: Cesium.ImageryLayer | null = null;
  private osmPolarSouthLayer: Cesium.ImageryLayer | null = null;
  private baseOsmLayer: Cesium.ImageryLayer | null = null;
  private lastLayers: GeographicLayer[] = [];
  private lastSelectedDate: string | undefined = undefined;
  private cameraAltitudeMeters = 20000000;

  constructor(viewer: Cesium.Viewer) {
    this.viewer = viewer;
    this.discoverExistingBaseLayers();
  }

  hasActiveGibsLayer(): boolean {
    return Array.from(this.activeOverlayEntries.values()).some(
      (entry) => entry.providerType === 'nasa-gibs'
    );
  }

  hasBlueMarbleBaseLayer(): boolean {
    return (
      Boolean(this.baseBlueMarbleLayer) &&
      isViewerAlive(this.viewer) &&
      (typeof this.viewer.imageryLayers.contains !== 'function' ||
        this.viewer.imageryLayers.contains(this.baseBlueMarbleLayer!))
    );
  }

  hasOsmPolarContinuityLayers(): boolean {
    return Boolean(this.osmPolarNorthLayer && this.osmPolarSouthLayer);
  }

  getFailedLayerIds(): ReadonlySet<string> {
    return this.failedLayerIds;
  }

  private discoverExistingBaseLayers(): void {
    if (!isViewerAlive(this.viewer)) return;
    const imageryLayers = this.viewer.imageryLayers;
    for (let i = 0; i < imageryLayers.length; i++) {
      const candidate = imageryLayers.get(i);
      if (isBlueMarbleCesiumLayer(candidate)) {
        if (!this.baseBlueMarbleLayer) {
          this.baseBlueMarbleLayer = candidate;
        }
        continue;
      }
      if (!this.baseOsmLayer) {
        this.baseOsmLayer = candidate;
      }
    }
  }

  /**
   * Ensures a single permanent NASA Blue Marble Next Generation layer exists at index 0.
   * Never creates duplicate Blue Marble instances across sync cycles.
   */
  private ensurePermanentBlueMarbleBase(): void {
    if (!isViewerAlive(this.viewer)) return;
    const imageryLayers = this.viewer.imageryLayers;

    if (
      this.baseBlueMarbleLayer &&
      (typeof imageryLayers.contains !== 'function' || imageryLayers.contains(this.baseBlueMarbleLayer))
    ) {
      return;
    }

    for (let i = 0; i < imageryLayers.length; i++) {
      const candidate = imageryLayers.get(i);
      if (isBlueMarbleCesiumLayer(candidate)) {
        this.baseBlueMarbleLayer = candidate;
        return;
      }
    }

    // Only inject dynamically when collection supports bottom-index ordering (full Cesium or V2 mocks)
    if (typeof imageryLayers.lowerToBottom !== 'function') {
      return;
    }

    try {
      const provider = createBlueMarbleBaseProvider();
      const added = imageryLayers.addImageryProvider(provider, 0);
      added.alpha = 1.0;
      added.show = true;
      applyBilinearFiltering(added);
      imageryLayers.lowerToBottom(added);
      this.baseBlueMarbleLayer = added;
      this.ownsBlueMarbleLayer = true;
    } catch (err) {
      console.warn('[NASA GIBS] Blue Marble permanent base init error caught safely:', err);
    }
  }

  /**
   * Ensures OpenStreetMap polar-cap continuity layers exist when bottom-index ordering is supported,
   * eliminating the WebMercator +/-85.051129 deg dark polar circle without modifying OSM tiles.
   */
  private ensureOsmPolarContinuityLayers(): void {
    if (!isViewerAlive(this.viewer)) return;
    const imageryLayers = this.viewer.imageryLayers;
    if (typeof imageryLayers.lowerToBottom !== 'function') {
      return;
    }

    const northPresent =
      this.osmPolarNorthLayer &&
      (typeof imageryLayers.contains !== 'function' ||
        imageryLayers.contains(this.osmPolarNorthLayer));
    const southPresent =
      this.osmPolarSouthLayer &&
      (typeof imageryLayers.contains !== 'function' ||
        imageryLayers.contains(this.osmPolarSouthLayer));

    if (northPresent && southPresent) {
      return;
    }

    try {
      const { north, south } = createOsmPolarCapProviders();
      if (!northPresent) {
        this.osmPolarNorthLayer = imageryLayers.addImageryProvider(north, 1);
      }
      if (!southPresent) {
        this.osmPolarSouthLayer = imageryLayers.addImageryProvider(south, 1);
      }
    } catch (err) {
      console.warn('[OSM] Polar continuity initialization skipped safely:', err);
    }
  }

  private getBaseOsmLayer(): Cesium.ImageryLayer | null {
    const imageryLayers = this.viewer.imageryLayers;
    if (
      this.baseOsmLayer &&
      this.baseOsmLayer !== this.baseBlueMarbleLayer &&
      this.baseOsmLayer !== this.osmPolarNorthLayer &&
      this.baseOsmLayer !== this.osmPolarSouthLayer &&
      (typeof imageryLayers.contains !== 'function' || imageryLayers.contains(this.baseOsmLayer))
    ) {
      return this.baseOsmLayer;
    }
    for (let i = 0; i < imageryLayers.length; i++) {
      const candidate = imageryLayers.get(i);
      if (
        candidate === this.baseBlueMarbleLayer ||
        candidate === this.osmPolarNorthLayer ||
        candidate === this.osmPolarSouthLayer ||
        isBlueMarbleCesiumLayer(candidate)
      ) {
        continue;
      }
      const isOwnedOverlay = Array.from(this.activeOverlayEntries.values()).some(
        (e) => e.cesiumLayer === candidate
      );
      if (!isOwnedOverlay) {
        this.baseOsmLayer = candidate;
        return candidate;
      }
    }
    return null;
  }

  private removeEntrySafely(entry: ActiveOverlayEntry): void {
    const provider =
      (entry.cesiumLayer as unknown as { imageryProvider?: unknown; provider?: unknown }).imageryProvider ??
      (entry.cesiumLayer as unknown as { provider?: unknown }).provider;
    disposeGibsProviderListeners(provider);

    if (isViewerAlive(this.viewer)) {
      const imageryLayers = this.viewer.imageryLayers;
      if (
        typeof imageryLayers.contains !== 'function' ||
        imageryLayers.contains(entry.cesiumLayer)
      ) {
        imageryLayers.remove(entry.cesiumLayer, true);
      }
    }
  }

  private enforceStackOrder(): void {
    if (!isViewerAlive(this.viewer)) return;
    const imageryLayers = this.viewer.imageryLayers;
    if (
      typeof imageryLayers.lowerToBottom !== 'function' ||
      typeof imageryLayers.raiseToTop !== 'function'
    ) {
      return;
    }

    if (
      this.osmPolarNorthLayer &&
      (typeof imageryLayers.contains !== 'function' ||
        imageryLayers.contains(this.osmPolarNorthLayer))
    ) {
      imageryLayers.lowerToBottom(this.osmPolarNorthLayer);
    }
    if (
      this.osmPolarSouthLayer &&
      (typeof imageryLayers.contains !== 'function' ||
        imageryLayers.contains(this.osmPolarSouthLayer))
    ) {
      imageryLayers.lowerToBottom(this.osmPolarSouthLayer);
    }
    if (
      this.baseBlueMarbleLayer &&
      (typeof imageryLayers.contains !== 'function' || imageryLayers.contains(this.baseBlueMarbleLayer))
    ) {
      imageryLayers.lowerToBottom(this.baseBlueMarbleLayer);
    }

    const orderedOverlays = Array.from(this.activeOverlayEntries.values()).sort(
      (a, b) => a.priority - b.priority
    );
    for (const entry of orderedOverlays) {
      if (
        typeof imageryLayers.contains !== 'function' ||
        imageryLayers.contains(entry.cesiumLayer)
      ) {
        imageryLayers.raiseToTop(entry.cesiumLayer);
      }
    }
  }

  private buildLayerSignature(layer: GeographicLayer, selectedDate?: string): string {
    if (layer.provider === 'bathymetry') {
      return 'gebco-latest|4326|512';
    }
    const effectiveTime = layer.timeSupported
      ? layer.currentTime || selectedDate || ''
      : 'static';
    const resolvedLayerName = layer.wmtsLayerName
      ? resolveTrueColorGibsLayer(layer.wmtsLayerName, effectiveTime)
      : '';
    return [
      resolvedLayerName,
      layer.tileMatrixSet || '',
      layer.format || '',
      String(layer.maxLevel ?? ''),
      effectiveTime,
    ].join('|');
  }

  private recordFatalLayerError(layerId: string): void {
    const next = (this.fatalErrorCounts.get(layerId) ?? 0) + 1;
    this.fatalErrorCounts.set(layerId, next);
    if (next >= FATAL_TILE_ERROR_FALLBACK_THRESHOLD && !this.failedLayerIds.has(layerId)) {
      this.failedLayerIds.add(layerId);
      console.warn(
        `[ImageryLayerManager] Layer '${layerId}' entered base-layer fallback after ${next} fatal tile failures.`
      );
      if (this.lastLayers.length > 0) {
        this.applyCompositionInPlace(
          computeScaleAwareImageryComposition({
            layers: this.lastLayers,
            cameraAltitudeMeters: this.cameraAltitudeMeters,
            selectedDate: this.lastSelectedDate,
            failedLayerIds: this.failedLayerIds,
          })
        );
      }
    }
  }

  private applyCompositionInPlace(composition: ScaleAwareImageryComposition): void {
    if (!isViewerAlive(this.viewer)) return;

    if (this.baseBlueMarbleLayer) {
      this.baseBlueMarbleLayer.alpha = composition.blueMarbleDecision.effectiveAlpha;
      this.baseBlueMarbleLayer.show = composition.blueMarbleDecision.effectiveShow;
    }

    for (const [id, entry] of this.activeOverlayEntries.entries()) {
      const decision = composition.decisions.get(id);
      if (decision) {
        entry.cesiumLayer.alpha = decision.effectiveAlpha;
        entry.cesiumLayer.show = decision.effectiveShow;
      }
    }

    const baseOsm = this.getBaseOsmLayer();
    if (baseOsm) {
      baseOsm.alpha = composition.osmEffectiveAlpha;
      baseOsm.show = composition.osmVisible;
    }
    if (this.osmPolarNorthLayer) {
      this.osmPolarNorthLayer.alpha = composition.osmEffectiveAlpha;
      this.osmPolarNorthLayer.show = composition.osmVisible;
    }
    if (this.osmPolarSouthLayer) {
      this.osmPolarSouthLayer.alpha = composition.osmEffectiveAlpha;
      this.osmPolarSouthLayer.show = composition.osmVisible;
    }
  }

  getCurrentComposition(): ScaleAwareImageryComposition | null {
    if (this.lastLayers.length === 0) return null;
    return computeScaleAwareImageryComposition({
      layers: this.lastLayers,
      cameraAltitudeMeters: this.cameraAltitudeMeters,
      selectedDate: this.lastSelectedDate,
      failedLayerIds: this.failedLayerIds,
    });
  }

  /**
   * Fast scale-aware opacity & fallback update triggered on camera altitude changes
   * without recreating imagery providers or issuing extra tile requests.
   */
  updateCameraAltitude(cameraAltitudeMeters: number): void {
    if (
      !Number.isFinite(cameraAltitudeMeters) ||
      this.lastLayers.length === 0 ||
      !isViewerAlive(this.viewer)
    ) {
      return;
    }
    this.cameraAltitudeMeters = cameraAltitudeMeters;
    const composition = computeScaleAwareImageryComposition({
      layers: this.lastLayers,
      cameraAltitudeMeters: this.cameraAltitudeMeters,
      selectedDate: this.lastSelectedDate,
      failedLayerIds: this.failedLayerIds,
    });
    this.applyCompositionInPlace(composition);
  }

  sync(
    layers: GeographicLayer[],
    selectedDate?: string,
    cameraAltitudeMeters?: number
  ): void {
    if (!isViewerAlive(this.viewer)) return;

    if (typeof cameraAltitudeMeters === 'number' && Number.isFinite(cameraAltitudeMeters)) {
      this.cameraAltitudeMeters = cameraAltitudeMeters;
    }
    this.lastLayers = layers;
    this.lastSelectedDate = selectedDate;

    const imageryLayers = this.viewer.imageryLayers;
    const enabledOverlays = layers.filter((l) => l.enabled && isManagedOverlayLayer(l));
    const enabledIds = new Set(enabledOverlays.map((l) => l.id));

    // Reset failure tracking for disabled layers so toggling back on attempts fresh loads
    for (const trackedId of Array.from(this.failedLayerIds)) {
      if (!enabledIds.has(trackedId)) {
        this.failedLayerIds.delete(trackedId);
        this.fatalErrorCounts.delete(trackedId);
      }
    }

    const composition = computeScaleAwareImageryComposition({
      layers,
      cameraAltitudeMeters: this.cameraAltitudeMeters,
      selectedDate,
      failedLayerIds: this.failedLayerIds,
    });

    // 0. Maintain permanent Blue Marble Next Generation base layer at index 0 & OSM polar continuity
    this.ensurePermanentBlueMarbleBase();
    this.ensureOsmPolarContinuityLayers();

    // 1. Remove overlays that are no longer enabled
    for (const [id, entry] of Array.from(this.activeOverlayEntries.entries())) {
      if (!enabledIds.has(id)) {
        this.removeEntrySafely(entry);
        this.activeOverlayEntries.delete(id);
      }
    }

    // 2. Add or update enabled overlays (updating alpha/show in-place when signature matches)
    for (const overlay of enabledOverlays) {
      const signature = this.buildLayerSignature(overlay, selectedDate);
      const priority = getOverlayStackPriority(overlay);
      const decision = composition.decisions.get(overlay.id);
      const existing = this.activeOverlayEntries.get(overlay.id);

      if (
        existing &&
        existing.signature === signature &&
        (typeof imageryLayers.contains !== 'function' ||
          imageryLayers.contains(existing.cesiumLayer))
      ) {
        existing.cesiumLayer.alpha = decision?.effectiveAlpha ?? overlay.opacity;
        existing.cesiumLayer.show = decision?.effectiveShow ?? true;
        continue;
      }

      // Signature changed (e.g. observation date changed): clear prior failure flag and recreate
      this.failedLayerIds.delete(overlay.id);
      this.fatalErrorCounts.delete(overlay.id);

      if (existing) {
        this.removeEntrySafely(existing);
        this.activeOverlayEntries.delete(overlay.id);
      }

      try {
        const provider =
          overlay.provider === 'bathymetry'
            ? createGebcoBathymetryProvider((err) => {
                console.warn('[GEBCO] Runtime provider error:', err);
                this.recordFatalLayerError(overlay.id);
              })
            : createGibsImageryProvider({
                layer: overlay,
                selectedDate,
                onError: (err) => {
                  console.warn('[NASA GIBS] Runtime provider error:', err);
                  this.recordFatalLayerError(overlay.id);
                },
              });

        if (provider) {
          const addedLayer = imageryLayers.addImageryProvider(provider);
          addedLayer.alpha = decision?.effectiveAlpha ?? overlay.opacity;
          addedLayer.show = decision?.effectiveShow ?? true;
          applyBilinearFiltering(addedLayer);

          // Conservative near-zero mask strictly for JPEG TrueColor polar-night / pre-2015 inter-orbit voids
          if (overlay.provider === 'nasa-gibs' && isTrueColorGibsLayer(overlay.wmtsLayerName)) {
            addedLayer.colorToAlpha = Cesium.Color.BLACK;
            addedLayer.colorToAlphaThreshold = TRUECOLOR_NODATA_ALPHA_THRESHOLD;
          }

          this.activeOverlayEntries.set(overlay.id, {
            layerId: overlay.id,
            providerType: overlay.provider,
            cesiumLayer: addedLayer,
            signature,
            priority,
          });
        }
      } catch (err) {
        console.warn('[ImageryLayerManager] Initialization error caught safely:', err);
      }
    }

    // 3. Enforce deterministic stack order & apply final scale-aware visibility/alpha
    this.enforceStackOrder();
    this.applyCompositionInPlace(
      computeScaleAwareImageryComposition({
        layers,
        cameraAltitudeMeters: this.cameraAltitudeMeters,
        selectedDate,
        failedLayerIds: this.failedLayerIds,
      })
    );
  }

  /**
   * Removes active scientific/thematic overlays while keeping the permanent Blue Marble base intact.
   */
  removeGibsLayer(): void {
    for (const entry of this.activeOverlayEntries.values()) {
      this.removeEntrySafely(entry);
    }
    this.activeOverlayEntries.clear();
  }

  dispose(): void {
    this.removeGibsLayer();
    this.fatalErrorCounts.clear();
    this.failedLayerIds.clear();

    const removeOwnedLayer = (layer: Cesium.ImageryLayer | null) => {
      if (!layer || !isViewerAlive(this.viewer)) return;
      const imageryLayers = this.viewer.imageryLayers;
      if (typeof imageryLayers.contains !== 'function' || imageryLayers.contains(layer)) {
        imageryLayers.remove(layer, true);
      }
    };

    removeOwnedLayer(this.osmPolarNorthLayer);
    removeOwnedLayer(this.osmPolarSouthLayer);
    this.osmPolarNorthLayer = null;
    this.osmPolarSouthLayer = null;

    if (this.baseBlueMarbleLayer && this.ownsBlueMarbleLayer) {
      const provider =
        (this.baseBlueMarbleLayer as unknown as { imageryProvider?: unknown; provider?: unknown })
          .imageryProvider ??
        (this.baseBlueMarbleLayer as unknown as { provider?: unknown }).provider;
      disposeGibsProviderListeners(provider);
      removeOwnedLayer(this.baseBlueMarbleLayer);
      this.baseBlueMarbleLayer = null;
      this.ownsBlueMarbleLayer = false;
    }
  }
}
