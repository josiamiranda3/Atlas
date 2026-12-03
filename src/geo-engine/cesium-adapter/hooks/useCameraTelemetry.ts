import { useEffect, RefObject } from 'react';
import * as Cesium from 'cesium';
import { useExplorerStore } from '@/stores/explorerStore';
import { safeToDegrees } from '../utils/cesiumMathUtils';
import { isViewerAlive } from '../utils/cesiumValidation';
import { useGeographicSelectionStore } from '@/stores/useGeographicSelectionStore';

/**
 * Subscribes to Cesium tile loading progress and camera movement events
 * to feed live camera telemetry, altitude, and viewport center coordinates to stores.
 */
export function useCameraTelemetry(
  viewerRef: RefObject<Cesium.Viewer | null>,
  isViewerReady: boolean
): void {
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!isViewerReady || !isViewerAlive(viewer)) return;

    const removeTileProgressListener = viewer.scene.globe.tileLoadProgressEvent.addEventListener(
      (queuedCount: number) => {
        useExplorerStore.getState().setTilesLoadingCount(queuedCount);
      }
    );

    const removeCameraListener = viewer.camera.changed.addEventListener(() => {
      try {
        if (!isViewerAlive(viewer)) return;

        let cartographic: Cesium.Cartographic | undefined = viewer.camera.positionCartographic;
        if (!cartographic && viewer.camera.positionWC && viewer.scene?.globe?.ellipsoid) {
          try {
            cartographic = Cesium.Cartographic.fromCartesian(
              viewer.camera.positionWC,
              viewer.scene.globe.ellipsoid
            );
          } catch {
            cartographic = undefined;
          }
        }

        if (
          cartographic &&
          typeof cartographic.latitude === 'number' &&
          Number.isFinite(cartographic.latitude) &&
          typeof cartographic.longitude === 'number' &&
          Number.isFinite(cartographic.longitude)
        ) {
          const lat = safeToDegrees(cartographic.latitude, 0);
          const lon = safeToDegrees(cartographic.longitude, 0);
          const alt = Number.isFinite(cartographic.height) ? cartographic.height : 0;
          const heading = Number.isFinite(viewer.camera.heading)
            ? safeToDegrees(viewer.camera.heading, 0)
            : 0;
          const pitch = Number.isFinite(viewer.camera.pitch)
            ? safeToDegrees(viewer.camera.pitch, -90)
            : -90;
          const roll = Number.isFinite(viewer.camera.roll)
            ? safeToDegrees(viewer.camera.roll, 0)
            : 0;

          if (Number.isFinite(lat) && Number.isFinite(lon)) {
            useExplorerStore.getState().setCamera({
              latitude: Number(lat.toFixed(4)),
              longitude: Number(lon.toFixed(4)),
              altitude: Math.round(alt),
              heading: Math.round(heading),
              pitch: Math.round(pitch),
              roll: Math.round(roll),
            });

            useGeographicSelectionStore.getState().setCameraAltitude(Math.round(alt));

            // Compute mathematical focal center on Earth surface at viewport center
            const canvas = viewer.scene.canvas;
            if (canvas && canvas.clientWidth > 0 && canvas.clientHeight > 0) {
              const centerPos = new Cesium.Cartesian2(
                canvas.clientWidth / 2,
                canvas.clientHeight / 2
              );
              const centerRay = viewer.camera.getPickRay(centerPos);
              let centerCartesian: Cesium.Cartesian3 | undefined;
              if (centerRay) {
                centerCartesian =
                  viewer.scene.globe.pick(centerRay, viewer.scene) ||
                  viewer.camera.pickEllipsoid(centerPos, viewer.scene.globe.ellipsoid);
              }

              if (centerCartesian) {
                const centerCarto = Cesium.Cartographic.fromCartesian(centerCartesian);
                if (
                  centerCarto &&
                  Number.isFinite(centerCarto.latitude) &&
                  Number.isFinite(centerCarto.longitude)
                ) {
                  const focalLat = safeToDegrees(centerCarto.latitude, lat);
                  const focalLon = safeToDegrees(centerCarto.longitude, lon);
                  useGeographicSelectionStore.getState().setCameraCenter({
                    latitude: Number(focalLat.toFixed(4)),
                    longitude: Number(focalLon.toFixed(4)),
                  });
                }
              } else {
                // Fallback to sub-satellite nadir coordinate when looking into deep space
                useGeographicSelectionStore.getState().setCameraCenter({
                  latitude: Number(lat.toFixed(4)),
                  longitude: Number(lon.toFixed(4)),
                });
              }
            }
          }
        }
      } catch (err) {
        console.warn('[useCameraTelemetry] Camera telemetry listener error safely handled:', err);
      }
    });

    return () => {
      if (isViewerAlive(viewer)) {
        if (typeof removeTileProgressListener === 'function') {
          removeTileProgressListener();
        }
        if (typeof removeCameraListener === 'function') {
          removeCameraListener();
        }
      }
    };
  }, [viewerRef, isViewerReady]);
}
