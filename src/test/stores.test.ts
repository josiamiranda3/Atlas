import { describe, it, expect, beforeEach } from 'vitest';
import { useExplorerStore } from '../stores/explorerStore';
import { useMeasurementStore } from '../stores/measurementStore';
import { useLayersStore } from '../stores/layersStore';

describe('Zustand State Management', () => {
  beforeEach(() => {
    useMeasurementStore.getState().clearActiveMeasurement();
  });

  it('manages camera and flyTo commands in explorerStore', () => {
    const store = useExplorerStore.getState();
    store.flyTo(-22.9, -43.1, 100000);

    const updated = useExplorerStore.getState();
    expect(updated.activeFlyTo).not.toBeNull();
    expect(updated.activeFlyTo?.latitude).toBe(-22.9);
    expect(updated.activeFlyTo?.longitude).toBe(-43.1);

    updated.clearFlyTo();
    expect(useExplorerStore.getState().activeFlyTo).toBeNull();
  });

  it('adds measurement points and calculates distances in measurementStore', () => {
    const store = useMeasurementStore.getState();
    store.setMode('distance');
    store.addPoint({ latitude: 0, longitude: 0 });
    store.addPoint({ latitude: 0, longitude: 1 });

    const state = useMeasurementStore.getState();
    expect(state.activePoints.length).toBe(2);
    expect(state.totalDistanceMeters).toBeGreaterThan(110000);

    state.removeLastPoint();
    expect(useMeasurementStore.getState().activePoints.length).toBe(1);
    expect(useMeasurementStore.getState().totalDistanceMeters).toBe(0);
  });

  it('toggles layer state and updates opacity in layersStore', () => {
    const store = useLayersStore.getState();
    const layerId = 'nasa-gibs-modis-truecolor';

    store.setLayerEnabled(layerId, true);
    expect(useLayersStore.getState().layers.find((l) => l.id === layerId)?.enabled).toBe(true);

    store.setLayerOpacity(layerId, 0.5);
    expect(useLayersStore.getState().layers.find((l) => l.id === layerId)?.opacity).toBe(0.5);
  });
});
