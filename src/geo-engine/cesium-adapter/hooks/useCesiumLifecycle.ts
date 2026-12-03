import { useEffect, RefObject } from 'react';
import * as Cesium from 'cesium';
import { useExplorerStore } from '@/stores/explorerStore';
import { useLayersStore } from '@/stores/layersStore';
import {
  computeActiveScaleConstraint,
  computeSlantRangeForAltitude,
} from '@/geo-engine/imagery/imageryResolutionPolicy';
import { safeToRadians } from '../utils/cesiumMathUtils';
import { isViewerAlive } from '../utils/cesiumValidation';

/**
 * Coordinates reactive Cesium scene settings (lighting, atmosphere, starfield,
 * scene projection morphing) and camera FlyTo / BoundingSphere flights.
 */
export function useCesiumLifecycle(
  viewerRef: RefObject<Cesium.Viewer | null>,
  isViewerReady: boolean
): void {
  const activeFlyTo = useExplorerStore((s) => s.activeFlyTo);
  const clearFlyTo = useExplorerStore((s) => s.clearFlyTo);
  const isDayNightLightingEnabled = useExplorerStore((s) => s.isDayNightLightingEnabled);
  const isAtmosphereEnabled = useExplorerStore((s) => s.isAtmosphereEnabled);
  const isStarfieldEnabled = useExplorerStore((s) => s.isStarfieldEnabled);
  const projection = useExplorerStore((s) => s.projection);

  // 1. FlyTo commands (True Centered Navigation via BoundingSphere and Bounds Framing)
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!isViewerReady || !isViewerAlive(viewer) || !activeFlyTo) return;

    const {
      latitude,
      longitude,
      altitude = 500000,
      heading = 0,
      pitch = -85,
      duration = 2.2,
      rectangle,
      targetAltitude,
      isOrbital,
    } = activeFlyTo;

    const orientation = {
      heading: safeToRadians(heading, 0),
      pitch: safeToRadians(pitch, -85),
      roll: 0.0,
    };

    viewer.camera.cancelFlight();

    const hasFittedCoordinates =
      typeof latitude === 'number' &&
      typeof longitude === 'number' &&
      Number.isFinite(latitude) &&
      Number.isFinite(longitude);

    if (rectangle && !(hasFittedCoordinates && typeof activeFlyTo.altitude === 'number' && Number.isFinite(activeFlyTo.altitude))) {
      const { west, south, east, north } = rectangle;
      const rect = Cesium.Rectangle.fromDegrees(west, south, east, north);

      viewer.camera.flyTo({
        destination: rect,
        orientation,
        duration,
        complete: () => {
          clearFlyTo();
          if (!isOrbital && isViewerAlive(viewer)) {
            const constraint = computeActiveScaleConstraint(useLayersStore.getState().layers);
            const currentHeight = viewer.camera.positionCartographic?.height ?? 0;
            if (constraint.hasRestriction && currentHeight < constraint.minSafeAltitudeMeters * 0.98) {
              const center = Cesium.Rectangle.center(rect);
              const centerLat = Cesium.Math.toDegrees(center.latitude);
              const centerLon = Cesium.Math.toDegrees(center.longitude);
              const slantRange = computeSlantRangeForAltitude(
                constraint.minSafeAltitudeMeters,
                pitch
              );
              useExplorerStore
                .getState()
                .flyTo(centerLat, centerLon, slantRange, heading, pitch, 1.0);
            }
          }
        },
        cancel: () => clearFlyTo(),
      });
    } else if (hasFittedCoordinates) {
      const targetElevation =
        isOrbital && targetAltitude !== undefined
          ? targetAltitude
          : typeof targetAltitude === 'number' && Number.isFinite(targetAltitude)
          ? targetAltitude
          : 0.0;

      const targetCartesian = Cesium.Cartesian3.fromDegrees(
        longitude,
        latitude,
        targetElevation
      );
      const boundingSphere = new Cesium.BoundingSphere(targetCartesian, 0.0);

      const defaultPitch = isOrbital ? -30 : -60;
      const targetPitch = pitch !== undefined ? pitch : defaultPitch;

      const activeConstraint = computeActiveScaleConstraint(useLayersStore.getState().layers);
      const minSlantRange =
        !isOrbital && activeConstraint.hasRestriction
          ? computeSlantRangeForAltitude(activeConstraint.minSafeAltitudeMeters, targetPitch)
          : 500;
      const effectiveRange = Math.max(minSlantRange, Math.max(500, altitude));

      viewer.camera.flyToBoundingSphere(boundingSphere, {
        offset: new Cesium.HeadingPitchRange(
          safeToRadians(heading, 0),
          safeToRadians(targetPitch, defaultPitch),
          effectiveRange
        ),
        duration,
        complete: () => clearFlyTo(),
        cancel: () => clearFlyTo(),
      });
    }
  }, [viewerRef, isViewerReady, activeFlyTo, clearFlyTo]);

  // 2. Lighting, Atmosphere & Starfield toggles
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!isViewerReady || !isViewerAlive(viewer)) return;

    const scene = viewer.scene;
    scene.globe.enableLighting = isDayNightLightingEnabled;
    scene.globe.showGroundAtmosphere = isAtmosphereEnabled;
    if (scene.skyAtmosphere) scene.skyAtmosphere.show = isAtmosphereEnabled;
    if (scene.skyBox) scene.skyBox.show = isStarfieldEnabled;
  }, [viewerRef, isViewerReady, isDayNightLightingEnabled, isAtmosphereEnabled, isStarfieldEnabled]);

  // 3. Projection morphing (3D, ColumbusView, 2D)
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!isViewerReady || !isViewerAlive(viewer)) return;

    const scene = viewer.scene;
    if (projection === '2D' && scene.mode !== Cesium.SceneMode.SCENE2D) {
      scene.morphTo2D(1.5);
    } else if (
      projection === 'ColumbusView' &&
      scene.mode !== Cesium.SceneMode.COLUMBUS_VIEW
    ) {
      scene.morphToColumbusView(1.5);
    } else if (projection === '3D' && scene.mode !== Cesium.SceneMode.SCENE3D) {
      scene.morphTo3D(1.5);
    }
  }, [viewerRef, isViewerReady, projection]);
}
