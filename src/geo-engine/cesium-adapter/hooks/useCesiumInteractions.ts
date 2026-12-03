import { useEffect, RefObject } from 'react';
import * as Cesium from 'cesium';
import { useExplorerStore } from '@/stores/explorerStore';
import { useLocationStore } from '@/stores/locationStore';
import { useEventsStore } from '@/stores/eventsStore';
import { useMeasurementStore } from '@/stores/measurementStore';
import { useWeatherStore } from '@/stores/weatherStore';
import { useGeographicSelectionStore } from '@/stores/useGeographicSelectionStore';
import { identifyFeatureAtCoordinates } from '@/core/services/geometryService';
import { CameraNavigationService } from '@/core/services/cameraNavigationService';
import { fetchWeatherForLocation } from '@/data-access/weather/openMeteoAdapter';
import { formatCoordinates } from '@/core/utilities/geodesic';
import { GeoLocation } from '@/types/geospatial';
import { safeToDegrees } from '../utils/cesiumMathUtils';
import { isViewerAlive } from '../utils/cesiumValidation';
import { getPickedEntityMetadata } from '../utils/cesiumEntityUtils';

/**
 * Manages ScreenSpaceEventHandler user interactions on the Cesium canvas:
 * single-click picking & geographic selection, live mouse coordinate tracking,
 * measurement point capture, weather click dispatch, and double-click camera zoom.
 */
export function useCesiumInteractions(
  viewerRef: RefObject<Cesium.Viewer | null>,
  isViewerReady: boolean
): void {
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!isViewerReady || !isViewerAlive(viewer)) return;

    const handler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);
    let weatherClickReqId = 0;

    // 1. Single Click: Entity picking, measurement, or direct geographic selection
    handler.setInputAction((movement: { position: Cesium.Cartesian2 }) => {
      if (!isViewerAlive(viewer)) return;

      const pickedObject = viewer.scene.pick(movement.position);

      const orbitalObj = getPickedEntityMetadata(pickedObject, '_orbitalObject');
      if (orbitalObj) {
        CameraNavigationService.focusOrbitalObject(orbitalObj);
        return;
      }

      const markerItem = getPickedEntityMetadata(pickedObject, '_markerItem');
      if (markerItem) {
        useGeographicSelectionStore.getState().setSelectedMarker(markerItem);
        useLocationStore.getState().setIsContextPanelOpen(true);
        return;
      }

      const eventData = getPickedEntityMetadata(pickedObject, '_naturalEvent');
      if (eventData) {
        useEventsStore.getState().setSelectedEvent(eventData);
        useGeographicSelectionStore.getState().setSelectedLocationMarker({
          id: eventData.id,
          name: eventData.title,
          latitude: eventData.coordinates.latitude,
          longitude: eventData.coordinates.longitude,
          altitude: 0,
          category: eventData.category,
          color:
            eventData.category === 'earthquakes'
              ? '#EF5350'
              : eventData.category === 'wildfires'
              ? '#F5A623'
              : eventData.category === 'severeStorms'
              ? '#36D6E8'
              : '#E040FB',
          formattedCoords: formatCoordinates(
            eventData.coordinates.latitude,
            eventData.coordinates.longitude,
            'decimal'
          ),
          visible: true,
        });
        useLocationStore.getState().setIsContextPanelOpen(true);
        return;
      }

      const locationFeature = getPickedEntityMetadata(pickedObject, '_locationFeature');
      if (locationFeature) {
        useLocationStore.getState().setSelectedLocation(locationFeature as GeoLocation);
        return;
      }

      // Raycast to 3D Globe Surface
      const ray = viewer.camera.getPickRay(movement.position);
      if (!ray) return;
      const cartesian =
        viewer.scene.globe.pick(ray, viewer.scene) ||
        viewer.camera.pickEllipsoid(movement.position, viewer.scene.globe.ellipsoid);

      if (!cartesian) return;

      const cartographic = Cesium.Cartographic.fromCartesian(cartesian);
      if (
        !cartographic ||
        typeof cartographic.latitude !== 'number' ||
        !Number.isFinite(cartographic.latitude) ||
        typeof cartographic.longitude !== 'number' ||
        !Number.isFinite(cartographic.longitude)
      ) {
        return;
      }

      const lat = safeToDegrees(cartographic.latitude, 0);
      const lon = safeToDegrees(cartographic.longitude, 0);
      const height = Number.isFinite(cartographic.height) ? cartographic.height : 0;

      // Measurement capture mode
      const currentMode = useMeasurementStore.getState().mode;
      if (currentMode !== 'idle') {
        useMeasurementStore.getState().addPoint({ latitude: lat, longitude: lon, altitude: height });
        return;
      }

      useLocationStore.getState().setClickedCoordinates({
        latitude: Number(lat.toFixed(4)),
        longitude: Number(lon.toFixed(4)),
        altitude: Math.round(height),
      });

      // Direct Geographic Selection
      const detected = identifyFeatureAtCoordinates(lat, lon);
      const formatted = formatCoordinates(lat, lon, 'decimal');
      const geoStore = useGeographicSelectionStore.getState();
      const locStore = useLocationStore.getState();

      if (detected.region) {
        geoStore.setSelectedRegion(detected.region);
        if (detected.country) {
          geoStore.setSelectedCountry(detected.country);
          locStore.setSelectedCountry(detected.country);
        }
        geoStore.setSelectedLocationMarker({
          id: `click_reg_${Date.now()}`,
          name: detected.region.name,
          latitude: lat,
          longitude: lon,
          altitude: height,
          category: 'region',
          color: '#A855F7',
          formattedCoords: formatted,
          visible: true,
        });
        locStore.setIsContextPanelOpen(true);
      } else if (detected.country) {
        geoStore.setSelectedCountry(detected.country);
        locStore.setSelectedCountry(detected.country);
        geoStore.setSelectedLocationMarker({
          id: `click_country_${Date.now()}`,
          name: detected.country.name,
          latitude: lat,
          longitude: lon,
          altitude: height,
          category: 'country',
          color: '#00E5FF',
          formattedCoords: formatted,
          visible: true,
        });
        locStore.setIsContextPanelOpen(true);
      } else {
        geoStore.setSelectedLocationMarker({
          id: `click_coord_${Date.now()}`,
          name: 'Geographic Coordinate',
          latitude: lat,
          longitude: lon,
          altitude: height,
          category: 'free_coordinate',
          color: '#00E5FF',
          formattedCoords: formatted,
          visible: true,
        });
        locStore.setSelectedLocation({
          id: `coord_${Date.now()}`,
          name: 'Coordinate Point',
          displayName: formatted,
          latitude: lat,
          longitude: lon,
          category: 'custom',
        });
        locStore.setIsContextPanelOpen(true);
      }

      // Live weather fetch if active module is Weather & Climate
      const currentActiveModule = useExplorerStore.getState().activeModule;
      if (currentActiveModule === 'weather') {
        const currentWeatherReq = ++weatherClickReqId;
        const weatherStore = useWeatherStore.getState();
        const labelName = `Observed Point (${lat.toFixed(2)}°, ${lon.toFixed(2)}°)`;
        weatherStore.setTargetLocation({
          name: labelName,
          latitude: lat,
          longitude: lon,
        });
        weatherStore.setLoading(true);
        fetchWeatherForLocation(lat, lon, labelName)
          .then((res) => {
            if (currentWeatherReq !== weatherClickReqId) return;
            const ws = useWeatherStore.getState();
            ws.setSelectedObservation(res.current);
            ws.setForecastData(res);
            ws.setLoading(false);
          })
          .catch((err) => {
            if (currentWeatherReq !== weatherClickReqId) return;
            console.error(err);
            useWeatherStore.getState().setLoading(false);
          });
      }
    }, Cesium.ScreenSpaceEventType.LEFT_CLICK);

    // 2. Pointer Move: Live cursor coordinate tracking
    handler.setInputAction((movement: { endPosition: Cesium.Cartesian2 }) => {
      if (!isViewerAlive(viewer)) return;

      const ray = viewer.camera.getPickRay(movement.endPosition);
      if (!ray) return;
      const cartesian =
        viewer.scene.globe.pick(ray, viewer.scene) ||
        viewer.camera.pickEllipsoid(movement.endPosition, viewer.scene.globe.ellipsoid);

      if (!cartesian) return;

      const cartographic = Cesium.Cartographic.fromCartesian(cartesian);
      if (
        cartographic &&
        typeof cartographic.latitude === 'number' &&
        Number.isFinite(cartographic.latitude) &&
        typeof cartographic.longitude === 'number' &&
        Number.isFinite(cartographic.longitude)
      ) {
        const lat = safeToDegrees(cartographic.latitude, 0);
        const lon = safeToDegrees(cartographic.longitude, 0);
        useGeographicSelectionStore.getState().setPointerCoordinates({
          latitude: Number(lat.toFixed(4)),
          longitude: Number(lon.toFixed(4)),
          altitude: Math.round(Number.isFinite(cartographic.height) ? cartographic.height : 0),
        });
      }
    }, Cesium.ScreenSpaceEventType.MOUSE_MOVE);

    // 3. Double Click: Focus & Zoom camera into clicked orbital object, event, region, country, or coordinate
    handler.setInputAction((movement: { position: Cesium.Cartesian2 }) => {
      if (!isViewerAlive(viewer)) return;

      const pickedObject = viewer.scene.pick(movement.position);
      const orbitalObj = getPickedEntityMetadata(pickedObject, '_orbitalObject');
      if (orbitalObj) {
        CameraNavigationService.focusOrbitalObject(orbitalObj);
        return;
      }

      const ev = getPickedEntityMetadata(pickedObject, '_naturalEvent');
      if (ev) {
        CameraNavigationService.flyToCoordinates(
          ev.coordinates.latitude,
          ev.coordinates.longitude,
          120000
        );
        return;
      }

      const ray = viewer.camera.getPickRay(movement.position);
      if (!ray) return;
      const cartesian =
        viewer.scene.globe.pick(ray, viewer.scene) ||
        viewer.camera.pickEllipsoid(movement.position, viewer.scene.globe.ellipsoid);

      if (!cartesian) return;

      const cartographic = Cesium.Cartographic.fromCartesian(cartesian);
      if (
        cartographic &&
        typeof cartographic.latitude === 'number' &&
        Number.isFinite(cartographic.latitude) &&
        typeof cartographic.longitude === 'number' &&
        Number.isFinite(cartographic.longitude)
      ) {
        const lat = safeToDegrees(cartographic.latitude, 0);
        const lon = safeToDegrees(cartographic.longitude, 0);
        const detected = identifyFeatureAtCoordinates(lat, lon);

        if (detected.region) {
          useGeographicSelectionStore.getState().setSelectedRegion(detected.region);
          if (detected.country) {
            useLocationStore.getState().setSelectedCountry(detected.country);
          }
          CameraNavigationService.flyToRegion(detected.region);
        } else if (detected.country) {
          useGeographicSelectionStore.getState().setSelectedCountry(detected.country);
          useLocationStore.getState().setSelectedCountry(detected.country);
          CameraNavigationService.flyToCountry(detected.country);
        } else {
          CameraNavigationService.flyToCoordinates(lat, lon, 18000);
        }
      }
    }, Cesium.ScreenSpaceEventType.LEFT_DOUBLE_CLICK);

    return () => {
      weatherClickReqId += 1;
      if (!handler.isDestroyed()) {
        handler.destroy();
      }
    };
  }, [viewerRef, isViewerReady]);
}
