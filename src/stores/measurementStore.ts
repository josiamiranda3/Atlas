import { create } from 'zustand';
import { MeasurementPoint, ActiveMeasurement } from '@/types/geospatial';
import { calculateTotalPathDistance, calculatePolygonArea } from '@/core/utilities/geodesic';

interface MeasurementState {
  mode: 'distance' | 'area' | 'idle';
  activePoints: MeasurementPoint[];
  completedMeasurements: ActiveMeasurement[];
  unit: 'metric' | 'imperial';
  totalDistanceMeters: number;
  totalAreaM2: number;

  setMode: (mode: 'distance' | 'area' | 'idle') => void;
  addPoint: (point: { latitude: number; longitude: number; altitude?: number }) => void;
  removeLastPoint: () => void;
  clearActiveMeasurement: () => void;
  saveCurrentMeasurement: (label?: string) => void;
  deleteSavedMeasurement: (id: string) => void;
  setUnit: (unit: 'metric' | 'imperial') => void;
}

export const useMeasurementStore = create<MeasurementState>((set, get) => ({
  mode: 'idle',
  activePoints: [],
  completedMeasurements: [],
  unit: 'metric',
  totalDistanceMeters: 0,
  totalAreaM2: 0,

  setMode: (mode) => set({ mode }),
  addPoint: (point) => {
    const newPoint: MeasurementPoint = {
      id: `pt_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      ...point,
    };
    const updatedPoints = [...get().activePoints, newPoint];
    const totalDistanceMeters = calculateTotalPathDistance(updatedPoints);
    const totalAreaM2 = get().mode === 'area' && updatedPoints.length >= 3
      ? calculatePolygonArea(updatedPoints)
      : 0;

    set({
      activePoints: updatedPoints,
      totalDistanceMeters,
      totalAreaM2,
    });
  },
  removeLastPoint: () => {
    const updatedPoints = get().activePoints.slice(0, -1);
    const totalDistanceMeters = calculateTotalPathDistance(updatedPoints);
    const totalAreaM2 = get().mode === 'area' && updatedPoints.length >= 3
      ? calculatePolygonArea(updatedPoints)
      : 0;

    set({
      activePoints: updatedPoints,
      totalDistanceMeters,
      totalAreaM2,
    });
  },
  clearActiveMeasurement: () =>
    set({
      activePoints: [],
      totalDistanceMeters: 0,
      totalAreaM2: 0,
    }),
  saveCurrentMeasurement: (label) => {
    const { mode, activePoints, totalDistanceMeters, totalAreaM2, unit } = get();
    if (activePoints.length < 2) return;

    const measurement: ActiveMeasurement = {
      id: `meas_${Date.now()}`,
      type: mode === 'area' ? 'area' : 'distance',
      points: activePoints,
      totalDistanceMeters,
      totalAreaM2: mode === 'area' ? totalAreaM2 : undefined,
      unit,
      createdAt: new Date().toISOString(),
      label: label || `${mode === 'area' ? 'Polygon Area' : 'Distance Path'} #${get().completedMeasurements.length + 1}`,
    };

    set((state) => ({
      completedMeasurements: [measurement, ...state.completedMeasurements],
      activePoints: [],
      totalDistanceMeters: 0,
      totalAreaM2: 0,
    }));
  },
  deleteSavedMeasurement: (id) =>
    set((state) => ({
      completedMeasurements: state.completedMeasurements.filter((m) => m.id !== id),
    })),
  setUnit: (unit) => set({ unit }),
}));
