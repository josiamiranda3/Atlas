import { useEffect, useRef, useState } from 'react';
import { useMeasurementStore } from '@/stores/measurementStore';
import { buildMeasurementGeoJson, downloadMeasurementGeoJson } from '../utils/measurementGeoJson';

export function useMeasurementLab() {
  const {
    mode,
    setMode,
    activePoints,
    totalDistanceMeters,
    totalAreaM2,
    unit,
    setUnit,
    removeLastPoint,
    clearActiveMeasurement,
    saveCurrentMeasurement,
    completedMeasurements,
  } = useMeasurementStore();

  const [labelInput, setLabelInput] = useState('');
  const [savedSuccess, setSavedSuccess] = useState(false);
  const savedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (savedTimerRef.current) {
        clearTimeout(savedTimerRef.current);
      }
    };
  }, []);

  const handleSave = () => {
    if (activePoints.length < 2) return;
    saveCurrentMeasurement(labelInput || undefined);
    setLabelInput('');
    setSavedSuccess(true);
    if (savedTimerRef.current) {
      clearTimeout(savedTimerRef.current);
    }
    savedTimerRef.current = setTimeout(() => setSavedSuccess(false), 2000);
  };

  const handleExportGeoJson = () => {
    if (activePoints.length === 0 && completedMeasurements.length === 0) return;

    const geoJson = buildMeasurementGeoJson({
      mode,
      activePoints,
      totalDistanceMeters,
      totalAreaM2,
    });
    downloadMeasurementGeoJson(geoJson);
  };

  return {
    mode,
    setMode,
    activePoints,
    totalDistanceMeters,
    totalAreaM2,
    unit,
    setUnit,
    removeLastPoint,
    clearActiveMeasurement,
    completedMeasurements,
    labelInput,
    setLabelInput,
    savedSuccess,
    handleSave,
    handleExportGeoJson,
  };
}
