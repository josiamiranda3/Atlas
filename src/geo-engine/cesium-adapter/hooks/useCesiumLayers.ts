import { useEffect, useRef, RefObject } from 'react';
import * as Cesium from 'cesium';
import { useExplorerStore } from '@/stores/explorerStore';
import { useLocationStore } from '@/stores/locationStore';
import { useLayersStore } from '@/stores/layersStore';
import { useEventsStore } from '@/stores/eventsStore';
import { useMeasurementStore } from '@/stores/measurementStore';
import { useMarkerStore } from '@/stores/useMarkerStore';
import { useGeographicSelectionStore } from '@/stores/useGeographicSelectionStore';
import { fetchOrbitalObjects } from '@/data-access/space/issAdapter';
import { VERIFIED_OCEAN_TRENCHES } from '@/data-access/geography/oceanData';
import { getCountryGeoJsonGeometry } from '@/data-access/geography/countryGeometries';
import { isViewerAlive } from '../utils/cesiumValidation';
import {
  computeActiveScaleConstraint,
  computeAdaptiveLayerCameraCommand,
  computeSlantRangeForAltitude,
} from '@/geo-engine/imagery/imageryResolutionPolicy';
import { ImageryLayerManager } from '../layers/ImageryLayer';
import { EventEntityManager } from '../managers/EventEntityManager';
import { MarkerEntityManager } from '../managers/MarkerEntityManager';
import { OrbitalEntityManager } from '../managers/OrbitalEntityManager';
import { MeasurementEntityManager } from '../managers/MeasurementEntityManager';
import { GeographicEntityManager } from '../managers/GeographicEntityManager';
import { SelectionEntityManager } from '../managers/SelectionEntityManager';

interface CesiumManagers {
  imagery: ImageryLayerManager;
  events: EventEntityManager;
  markers: MarkerEntityManager;
  orbital: OrbitalEntityManager;
  measurement: MeasurementEntityManager;
  geographic: GeographicEntityManager;
  selection: SelectionEntityManager;
}

const DEFAULT_CESIUM_MIN_ZOOM_DISTANCE = 1.0;

/**
 * Coordinates all CesiumJS Entity Managers and the Imagery Layer Manager,
 * connecting reactive Zustand store slices to their dedicated managers
 * with strict per-manager entity ownership and safe disposal.
 */
export function useCesiumLayers(
  viewerRef: RefObject<Cesium.Viewer | null>,
  isViewerReady: boolean
): void {
  const managersRef = useRef<CesiumManagers | null>(null);
  const previousRestrictedIdsRef = useRef<string[]>([]);

  const activeModule = useExplorerStore((s) => s.activeModule);
  const selectedLocation = useLocationStore((s) => s.selectedLocation);
  const selectedCountry = useLocationStore((s) => s.selectedCountry);
  const markers = useMarkerStore((s) => s.markers);
  const categoryVisibility = useMarkerStore((s) => s.categoryVisibility);
  const activeFocusedMarkerId = useMarkerStore((s) => s.activeFocusedMarkerId);
  const selectedContinent = useGeographicSelectionStore((s) => s.selectedContinent);
  const geoSelectedCountry = useGeographicSelectionStore((s) => s.selectedCountry);
  const geoSelectedRegion = useGeographicSelectionStore((s) => s.selectedRegion);
  const selectedLocationMarker = useGeographicSelectionStore((s) => s.selectedLocationMarker);
  const layers = useLayersStore((s) => s.layers);
  const selectedDate = useLayersStore((s) => s.selectedDate);
  const events = useEventsStore((s) => s.events);
  const selectedEvent = useEventsStore((s) => s.selectedEvent);
  const filter = useEventsStore((s) => s.filter);
  const measurementMode = useMeasurementStore((s) => s.mode);
  const activePoints = useMeasurementStore((s) => s.activePoints);

  // Initialize managers when Viewer is ready; dispose safely on teardown
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!isViewerReady || !isViewerAlive(viewer)) return;

    const managers: CesiumManagers = {
      imagery: new ImageryLayerManager(viewer),
      events: new EventEntityManager(viewer),
      markers: new MarkerEntityManager(viewer),
      orbital: new OrbitalEntityManager(viewer),
      measurement: new MeasurementEntityManager(viewer),
      geographic: new GeographicEntityManager(viewer),
      selection: new SelectionEntityManager(viewer),
    };
    managersRef.current = managers;
    previousRestrictedIdsRef.current = computeActiveScaleConstraint(
      useLayersStore.getState().layers
    ).restrictedLayerIds;

    return () => {
      if (isViewerAlive(viewer) && viewer.scene?.screenSpaceCameraController) {
        viewer.scene.screenSpaceCameraController.minimumZoomDistance =
          DEFAULT_CESIUM_MIN_ZOOM_DISTANCE;
      }
      managers.imagery.dispose();
      managers.events.dispose();
      managers.markers.dispose();
      managers.orbital.dispose();
      managers.measurement.dispose();
      managers.geographic.dispose();
      managers.selection.dispose();
      managersRef.current = null;
    };
  }, [viewerRef, isViewerReady]);

  // 1. Imagery Layers (NASA GIBS, GEBCO & OpenStreetMap) + adaptive camera scale ceiling
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!isViewerReady || !managersRef.current || !isViewerAlive(viewer)) return;

    const explorerState = useExplorerStore.getState();
    const geoState = useGeographicSelectionStore.getState();
    const currentCamera = explorerState.camera;

    managersRef.current.imagery.sync(layers, selectedDate, currentCamera.altitude);

    const adaptation = computeAdaptiveLayerCameraCommand({
      layers,
      previousRestrictedLayerIds: previousRestrictedIdsRef.current,
      currentCamera,
      focalCenter: geoState.cameraCenter,
      selectedMarker: geoState.selectedLocationMarker,
    });
    previousRestrictedIdsRef.current = adaptation.nextRestrictedLayerIds;

    if (viewer.scene?.screenSpaceCameraController) {
      viewer.scene.screenSpaceCameraController.minimumZoomDistance =
        adaptation.constraint.hasRestriction
          ? computeSlantRangeForAltitude(
              adaptation.constraint.minSafeAltitudeMeters,
              currentCamera.pitch
            )
          : DEFAULT_CESIUM_MIN_ZOOM_DISTANCE;
    }

    if (adaptation.shouldAdapt && adaptation.flyToCommand) {
      const cmd = adaptation.flyToCommand;
      explorerState.flyTo(
        cmd.latitude,
        cmd.longitude,
        cmd.altitude,
        cmd.heading,
        cmd.pitch,
        cmd.duration
      );
    }
  }, [viewerRef, isViewerReady, layers, selectedDate]);

  useEffect(() => {
    const viewer = viewerRef.current;
    if (!isViewerReady || !managersRef.current) return;
    let lastUpdatedAltitude = useExplorerStore.getState().camera.altitude;
    let lastUpdatedPitch = useExplorerStore.getState().camera.pitch;

    const unsubscribe = useExplorerStore.subscribe((state) => {
      const alt = state.camera.altitude;
      const pitch = state.camera.pitch;
      if (!Number.isFinite(alt) || !managersRef.current) return;

      // Keep Cesium wheel/pinch slant minimumZoomDistance aligned with camera pitch
      if (
        Number.isFinite(pitch) &&
        Math.abs(pitch - lastUpdatedPitch) >= 1 &&
        isViewerAlive(viewer) &&
        viewer.scene?.screenSpaceCameraController
      ) {
        lastUpdatedPitch = pitch;
        const constraint = computeActiveScaleConstraint(useLayersStore.getState().layers);
        if (constraint.hasRestriction) {
          viewer.scene.screenSpaceCameraController.minimumZoomDistance =
            computeSlantRangeForAltitude(constraint.minSafeAltitudeMeters, pitch);
        }
      }

      const threshold = alt <= 500000 || lastUpdatedAltitude <= 500000 ? 0.005 : 0.02;
      if (Math.abs(alt - lastUpdatedAltitude) / Math.max(1, lastUpdatedAltitude) < threshold) {
        return;
      }
      lastUpdatedAltitude = alt;
      managersRef.current.imagery.updateCameraAltitude(alt);
    });

    return () => {
      unsubscribe();
    };
  }, [viewerRef, isViewerReady]);

  // 2. Natural Events & Risks Entities
  useEffect(() => {
    if (!isViewerReady || !managersRef.current) return;
    managersRef.current.events.update(events, selectedEvent, filter);
  }, [isViewerReady, events, selectedEvent, filter]);

  // 3. Orbital Objects (ISS, Tiangong CSS, Hubble HST)
  useEffect(() => {
    if (!isViewerReady || !managersRef.current) return;
    const orbitalManager = managersRef.current.orbital;

    if (activeModule !== 'space') {
      orbitalManager.clear();
      return;
    }

    let cancelled = false;

    const updateOrbitalObjects = async () => {
      try {
        const objects = await fetchOrbitalObjects();
        if (cancelled || !isViewerAlive(viewerRef.current)) return;
        orbitalManager.update(objects);
      } catch (e) {
        console.warn('[useCesiumLayers] Orbital objects render error:', e);
      }
    };

    updateOrbitalObjects();
    const intervalId = setInterval(updateOrbitalObjects, 5000);

    return () => {
      cancelled = true;
      clearInterval(intervalId);
      orbitalManager.clear();
    };
  }, [viewerRef, isViewerReady, activeModule]);

  // 4. Ocean Trenches (Ocean Explorer)
  useEffect(() => {
    if (!isViewerReady || !managersRef.current) return;
    managersRef.current.geographic.updateOceanTrenches(
      activeModule === 'oceans',
      VERIFIED_OCEAN_TRENCHES
    );
  }, [isViewerReady, activeModule]);

  // 5. Active Measurement Geometries
  useEffect(() => {
    if (!isViewerReady || !managersRef.current) return;
    managersRef.current.measurement.update(activePoints, measurementMode);
  }, [isViewerReady, activePoints, measurementMode]);

  // 6. Territory Highlight (Real GeoJSON Borders for Selected Country / Region / Location)
  useEffect(() => {
    if (!isViewerReady || !managersRef.current) return;

    if (geoSelectedRegion) {
      managersRef.current.geographic.updateTerritorySelection({
        bounds: geoSelectedRegion.bounds,
        color: '#A855F7',
      });
      return;
    }

    const activeCountry = geoSelectedCountry || selectedCountry;
    if (activeCountry) {
      managersRef.current.geographic.updateTerritorySelection({
        bounds: activeCountry.bounds,
        geometry: activeCountry.geometry ?? getCountryGeoJsonGeometry(activeCountry.id),
        color: '#00E5FF',
      });
      return;
    }

    if (selectedLocation?.bounds) {
      managersRef.current.geographic.updateTerritorySelection({
        bounds: selectedLocation.bounds,
      });
      return;
    }

    managersRef.current.geographic.updateTerritorySelection(null);
  }, [isViewerReady, geoSelectedRegion, geoSelectedCountry, selectedCountry, selectedLocation]);

  // 7. Selected Continent Boundaries & Label
  useEffect(() => {
    if (!isViewerReady || !managersRef.current) return;
    managersRef.current.geographic.updateContinent(selectedContinent);
  }, [isViewerReady, selectedContinent]);

  // 8. Smart Geographic Location Markers
  useEffect(() => {
    if (!isViewerReady || !managersRef.current) return;
    managersRef.current.markers.update(markers, categoryVisibility, activeFocusedMarkerId);
  }, [isViewerReady, markers, categoryVisibility, activeFocusedMarkerId]);

  // 9. Single Persistent Active Geographic Selection Marker
  useEffect(() => {
    if (!isViewerReady || !managersRef.current) return;
    managersRef.current.selection.update(selectedLocationMarker);
  }, [isViewerReady, selectedLocationMarker]);
}
