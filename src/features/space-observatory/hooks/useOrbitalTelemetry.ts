import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchOrbitalObjects, OrbitalObject } from '@/data-access/space/issAdapter';
import { CameraNavigationService } from '@/core/services/cameraNavigationService';

export function useOrbitalTelemetry() {
  const [orbitalObjects, setOrbitalObjects] = useState<OrbitalObject[]>([]);
  const [selectedObjectId, setSelectedObjectId] = useState<string>('iss');
  const [isLoading, setIsLoading] = useState(false);
  const requestIdRef = useRef(0);

  const refreshTelemetry = useCallback(async () => {
    const currentReq = ++requestIdRef.current;
    setIsLoading(true);
    try {
      const objects = await fetchOrbitalObjects();
      if (currentReq === requestIdRef.current) {
        setOrbitalObjects(objects);
      }
    } catch (e) {
      console.warn('Orbital telemetry refresh error:', e);
    } finally {
      if (currentReq === requestIdRef.current) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    refreshTelemetry();
    const interval = setInterval(refreshTelemetry, 5000);
    return () => {
      clearInterval(interval);
      requestIdRef.current += 1;
    };
  }, [refreshTelemetry]);

  const activeObject = orbitalObjects.find((o) => o.id === selectedObjectId) || orbitalObjects[0];

  const handleFocusOrbitalPosition = () => {
    if (!activeObject) return;
    CameraNavigationService.focusOrbitalObject(activeObject);
  };

  const handleFlyToSubSatellitePoint = () => {
    if (!activeObject) return;
    CameraNavigationService.flyToSubSatellitePoint(activeObject);
  };

  return {
    orbitalObjects,
    selectedObjectId,
    setSelectedObjectId,
    activeObject,
    isLoading,
    refreshTelemetry,
    handleFocusOrbitalPosition,
    handleFlyToSubSatellitePoint,
  };
}
