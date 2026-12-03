// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup, act } from '@testing-library/react';
import { WeatherClimateView } from '../features/weather-climate/WeatherClimateView';
import {
  convertTemperature,
  buildWeatherSearchItems,
  formatWeatherLocationLabel,
} from '../features/weather-climate/utils/weatherUtils';
import { ExplorationJournalView } from '../features/exploration-journal/ExplorationJournalView';
import {
  parseJournalTags,
  filterJournalBookmarks,
} from '../features/exploration-journal/utils/journalUtils';
import { NaturalEventsView } from '../features/natural-events/NaturalEventsView';
import {
  filterNaturalEvents,
  getEventMarkerColor,
} from '../features/natural-events/utils/naturalEventsUtils';
import { MeasurementLabView } from '../features/measurement-lab/MeasurementLabView';
import { buildMeasurementGeoJson } from '../features/measurement-lab/utils/measurementGeoJson';
import { SpaceObservatoryView } from '../features/space-observatory/SpaceObservatoryView';
import { useWeatherStore } from '../stores/weatherStore';
import { useJournalStore } from '../stores/journalStore';
import { useEventsStore } from '../stores/eventsStore';
import { useMeasurementStore } from '../stores/measurementStore';
import { useExplorerStore } from '../stores/explorerStore';
import { useLocationStore } from '../stores/locationStore';
import { usePreferencesStore } from '../stores/preferencesStore';
import { CameraNavigationService } from '../core/services/cameraNavigationService';
import * as openMeteoAdapter from '../data-access/weather/openMeteoAdapter';
import * as usgsAdapter from '../data-access/usgs/earthquakeAdapter';
import * as eonetAdapter from '../data-access/nasa/eonetAdapter';
import * as issAdapter from '../data-access/space/issAdapter';
import { GLOBAL_COUNTRIES } from '../data-access/geography/countryDataset';
import { WeatherData } from '../types/weather';
import { NaturalEvent } from '../types/events';
import { JournalBookmark } from '../types/journal';

const MOCK_PROVENANCE = {
  provider: 'Test Provider',
  sourceUrl: 'https://example.test',
  retrievedAt: '2026-01-01T00:00:00.000Z',
};

const createMockWeatherData = (locationName: string, tempC: number = 25): WeatherData => ({
  current: {
    latitude: -15.7975,
    longitude: -47.8919,
    locationName,
    temperature: tempC,
    apparentTemperature: tempC + 1,
    relativeHumidity: 62,
    windSpeed: 14,
    windDirection: 120,
    precipitation: 0,
    surfacePressure: 1014,
    cloudCover: 20,
    weatherCode: 1,
    weatherDescription: 'Mainly Clear',
    isDay: true,
    observedAt: '2026-01-01T12:00:00.000Z',
    source: MOCK_PROVENANCE,
  },
  forecast: [
    {
      date: '2026-01-02',
      weatherCode: 0,
      weatherDescription: 'Clear Sky',
      tempMax: 29,
      tempMin: 18,
      precipitationProbability: 10,
      windSpeedMax: 18,
    },
  ],
  units: {
    temperature: '°C',
    windSpeed: 'km/h',
    precipitation: 'mm',
    pressure: 'hPa',
  },
});

describe('ATLAS EARTH — Phase 4: Feature Modules Modularization', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    usePreferencesStore.setState({ language: 'en' });
    useLocationStore.getState().setSelectedCountry(null);
    useLocationStore.getState().setSelectedLocation(null);
    useExplorerStore.getState().clearFlyTo();
  });

  afterEach(() => {
    cleanup();
  });

  // 1. WEATHER CLIMATE MODULE
  describe('1. WeatherClimate Module', () => {
    beforeEach(() => {
      useWeatherStore.setState({
        targetLocation: { name: 'Brasília, Brazil', latitude: -15.7975, longitude: -47.8919 },
        selectedObservation: null,
        forecastData: null,
        temperatureUnit: '°C',
        isLoading: false,
        errorMessage: null,
      });
    });

    it('computes pure temperature conversions, search items, and formatted labels', () => {
      expect(convertTemperature(25, '°C')).toBe(25);
      expect(convertTemperature(25, '°F')).toBe(77);

      const japan = GLOBAL_COUNTRIES.find((c) => c.id === 'japan')!;
      const items = buildWeatherSearchItems(
        [{ country: japan, matchType: 'exact', score: 99 }],
        [
          {
            id: 'city_1',
            name: 'Tokyo',
            displayName: 'Tokyo, Japan',
            latitude: 35.6895,
            longitude: 139.6917,
            category: 'city',
            countryName: 'Japan',
            countryCode: 'JP',
          },
        ]
      );
      expect(items).toHaveLength(2);
      expect(items[0].type).toBe('country');
      expect(formatWeatherLocationLabel(items[0])).toContain('Capital Station:');
      expect(formatWeatherLocationLabel(items[1])).toBe('Tokyo, Japan');
    });

    it('loads initial weather observation and toggles °C / °F readout cleanly', async () => {
      vi.spyOn(openMeteoAdapter, 'fetchWeatherForLocation').mockResolvedValue(
        createMockWeatherData('Brasília, Brazil', 25)
      );

      render(<WeatherClimateView />);

      await waitFor(() => {
        expect(screen.getByText('Brasília, Brazil')).toBeInTheDocument();
      });
      expect(screen.getByText('25°C')).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: '°F' }));
      expect(screen.getByText('77°F')).toBeInTheDocument();
    });

    it('supports country and city weather search and routes navigation via CameraNavigationService', async () => {
      useWeatherStore.setState({
        selectedObservation: createMockWeatherData('Brasília, Brazil', 25).current,
      });

      const flyCountrySpy = vi
        .spyOn(CameraNavigationService, 'flyToCountry')
        .mockImplementation(() => ({} as never));
      const fetchWeatherSpy = vi
        .spyOn(openMeteoAdapter, 'fetchWeatherForLocation')
        .mockResolvedValue(createMockWeatherData('Capital Station: Tokyo', 19));

      vi.spyOn(openMeteoAdapter, 'searchOpenMeteoLocations').mockResolvedValue([]);

      render(<WeatherClimateView />);

      const input = screen.getByPlaceholderText(/search/i);
      fireEvent.change(input, { target: { value: 'Japão' } });

      await waitFor(() => {
        expect(screen.getByText('Japan')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByText('Japan'));

      await waitFor(() => {
        expect(flyCountrySpy).toHaveBeenCalledTimes(1);
        expect(fetchWeatherSpy).toHaveBeenCalled();
      });
    });
  });

  // 2. EXPLORATION JOURNAL MODULE
  describe('2. ExplorationJournal Module', () => {
    beforeEach(() => {
      useJournalStore.setState({
        bookmarks: [],
        isLoading: false,
        selectedBookmark: null,
      });
      useExplorerStore.setState({
        camera: {
          latitude: -12.9714,
          longitude: -38.5014,
          altitude: 45000,
          heading: 0,
          pitch: -60,
          roll: 0,
        },
      });
    });

    it('parses tags and filters bookmarks by title, notes, and tags', () => {
      expect(parseJournalTags(' glacier, volcano , ')).toEqual(['glacier', 'volcano']);
      expect(parseJournalTags('   ')).toEqual(['field-study']);

      const sample: JournalBookmark[] = [
        {
          id: 'bm_1',
          title: 'Salvador Coast',
          notes: 'Bay bathymetry note',
          tags: ['bahia', 'ocean'],
          category: 'observation',
          coordinates: { latitude: -12.9714, longitude: -38.5014 },
          cameraState: { latitude: -12.9714, longitude: -38.5014, altitude: 45000, heading: 0, pitch: -60, roll: 0 },
          createdAt: '',
          updatedAt: '',
        },
      ];
      expect(filterJournalBookmarks(sample, 'bahia')).toHaveLength(1);
      expect(filterJournalBookmarks(sample, 'glacier')).toHaveLength(0);
    });

    it('renders empty state, adds bookmark capturing camera coords, and flies to exact bookmark coords', async () => {
      vi.spyOn(useJournalStore.getState(), 'loadBookmarks').mockResolvedValue();
      const flyExactSpy = vi
        .spyOn(CameraNavigationService, 'flyToExactLocation')
        .mockImplementation(() => ({} as never));

      render(<ExplorationJournalView />);

      expect(screen.getByText(/No field notes yet/i)).toBeInTheDocument();

      // Open add form
      fireEvent.click(screen.getByTitle(/save current view/i));
      const titleInput = screen.getByPlaceholderText(/title/i);
      fireEvent.change(titleInput, { target: { value: 'Andes Ridge' } });
      fireEvent.click(screen.getByRole('button', { name: 'Save Entry' }));

      await waitFor(() => {
        expect(screen.getByText('Andes Ridge')).toBeInTheDocument();
      });

      const saved = useJournalStore.getState().bookmarks[0];
      expect(saved.coordinates.latitude).toBe(-12.9714);
      expect(saved.coordinates.longitude).toBe(-38.5014);

      fireEvent.click(screen.getByTitle(/fly/i));
      expect(flyExactSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          latitude: -12.9714,
          longitude: -38.5014,
          category: 'saved_location',
        })
      );
    });
  });

  // 3. NATURAL EVENTS MODULE
  describe('3. NaturalEvents Module', () => {
    const sampleEvents: NaturalEvent[] = [
      {
        id: 'usgs_1',
        title: 'M 6.2 - Pacific Rim',
        category: 'earthquakes',
        categoryLabel: 'Earthquake',
        coordinates: { latitude: 35.1, longitude: 140.2 },
        magnitude: 6.2,
        depthKm: 24,
        occurredAt: '2026-01-01T00:00:00.000Z',
        status: 'active',
        geometryType: 'Point',
        source: MOCK_PROVENANCE,
      },
      {
        id: 'eonet_1',
        title: 'Amazon Thermal Anomaly',
        category: 'wildfires',
        categoryLabel: 'Wildfire',
        coordinates: { latitude: -8.5, longitude: -62.3 },
        occurredAt: '2026-01-01T00:00:00.000Z',
        status: 'active',
        geometryType: 'Point',
        source: MOCK_PROVENANCE,
      },
    ];

    beforeEach(() => {
      useEventsStore.setState({
        events: [],
        selectedEvent: null,
        filter: {
          category: 'all',
          timeRangeHours: 168,
          status: 'active',
          minMagnitude: 0,
          searchQuery: '',
        },
        isLoading: false,
        errorMessage: null,
      });
    });

    it('filters events by category and minimum magnitude and resolves category marker colors', () => {
      expect(
        filterNaturalEvents(sampleEvents, {
          category: 'earthquakes',
          minMagnitude: 6.0,
          timeRangeHours: 168,
          status: 'active',
        })
      ).toHaveLength(1);
      expect(getEventMarkerColor('earthquakes')).toBe('#EF5350');
      expect(getEventMarkerColor('wildfires')).toBe('#F5A623');
    });

    it('loads USGS + NASA EONET feeds resiliently and navigates cleanly to selected event', async () => {
      vi.spyOn(console, 'warn').mockImplementation(() => {});
      vi.spyOn(usgsAdapter, 'fetchUsgsEarthquakes').mockResolvedValue([sampleEvents[0]]);
      vi.spyOn(eonetAdapter, 'fetchNasaEonetEvents').mockRejectedValue(
        new Error('EONET unavailable')
      );
      const flyExactSpy = vi
        .spyOn(CameraNavigationService, 'flyToExactLocation')
        .mockImplementation(() => ({} as never));

      render(<NaturalEventsView />);

      await waitFor(() => {
        expect(screen.getByText('M 6.2 - Pacific Rim')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByText('M 6.2 - Pacific Rim'));
      expect(useEventsStore.getState().selectedEvent?.id).toBe('usgs_1');
      expect(flyExactSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'usgs_1',
          latitude: 35.1,
          longitude: 140.2,
          color: '#EF5350',
        })
      );
    });
  });

  // 4. MEASUREMENT LAB MODULE
  describe('4. MeasurementLab Module', () => {
    beforeEach(() => {
      useMeasurementStore.setState({
        mode: 'idle',
        activePoints: [],
        completedMeasurements: [],
        unit: 'metric',
        totalDistanceMeters: 0,
        totalAreaM2: 0,
      });
    });

    it('builds valid GeoJSON LineString and closed-ring Polygon FeatureCollections', () => {
      const lineGeo = buildMeasurementGeoJson({
        mode: 'distance',
        activePoints: [
          { id: 'p1', latitude: 0, longitude: 0 },
          { id: 'p2', latitude: 1, longitude: 1 },
        ],
        totalDistanceMeters: 157000,
        totalAreaM2: 0,
      });
      expect(lineGeo.features[0].geometry.type).toBe('LineString');

      const polyGeo = buildMeasurementGeoJson({
        mode: 'area',
        activePoints: [
          { id: 'p1', latitude: 0, longitude: 0 },
          { id: 'p2', latitude: 0, longitude: 1 },
          { id: 'p3', latitude: 1, longitude: 1 },
        ],
        totalDistanceMeters: 300000,
        totalAreaM2: 12000000,
      });
      expect(polyGeo.features[0].geometry.type).toBe('Polygon');
      if (polyGeo.features[0].geometry.type === 'Polygon') {
        expect(polyGeo.features[0].geometry.coordinates[0]).toHaveLength(4);
      }
    });

    it('switches measurement modes, switches units, saves measurement, and clears points', () => {
      render(<MeasurementLabView />);

      expect(screen.getByText(/Select Distance or Area mode/i)).toBeInTheDocument();

      act(() => {
        useMeasurementStore.getState().setMode('distance');
        useMeasurementStore.getState().addPoint({ latitude: 0, longitude: 0 });
        useMeasurementStore.getState().addPoint({ latitude: 0, longitude: 1 });
      });

      expect(screen.getByText(/Undo Vertex/i)).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'MI / FT' }));
      expect(useMeasurementStore.getState().unit).toBe('imperial');

      fireEvent.change(screen.getByPlaceholderText(/Measurement label/i), {
        target: { value: 'Equator Segment' },
      });
      fireEvent.click(screen.getByRole('button', { name: /Save/i }));

      expect(useMeasurementStore.getState().completedMeasurements).toHaveLength(1);
      expect(useMeasurementStore.getState().completedMeasurements[0].label).toBe('Equator Segment');
    });
  });

  // 5. SPACE OBSERVATORY MODULE
  describe('5. SpaceObservatory Module', () => {
    const mockOrbital: issAdapter.OrbitalObject[] = [
      {
        id: 'iss',
        name: 'ISS (ZARYA)',
        noradId: 25544,
        latitude: 12.3456,
        longitude: -45.6789,
        altitudeKm: 420,
        velocityKmh: 27600,
        visibility: 'daylight',
        timestamp: 1700000000,
        subSatellitePoint: { latitude: 12.3456, longitude: -45.6789 },
        source: MOCK_PROVENANCE,
      },
      {
        id: 'tiangong',
        name: 'Tiangong (CSS)',
        noradId: 48274,
        latitude: -22.1,
        longitude: 110.4,
        altitudeKm: 390,
        velocityKmh: 27650,
        visibility: 'eclipsed',
        timestamp: 1700000000,
        subSatellitePoint: { latitude: -22.1, longitude: 110.4 },
        source: MOCK_PROVENANCE,
      },
    ];

    it('renders orbital telemetry, switches spacecraft, and invokes dual orbital/nadir camera actions', async () => {
      vi.spyOn(issAdapter, 'fetchOrbitalObjects').mockResolvedValue(mockOrbital);
      const focusOrbitalSpy = vi
        .spyOn(CameraNavigationService, 'focusOrbitalObject')
        .mockImplementation(() => ({} as never));
      const flySubSatSpy = vi
        .spyOn(CameraNavigationService, 'flyToSubSatellitePoint')
        .mockImplementation(() => ({} as never));

      render(<SpaceObservatoryView />);

      await waitFor(() => {
        expect(screen.getByText('NORAD #25544')).toBeInTheDocument();
      });
      expect(screen.getByText('420 km')).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: /Focus 3D Orbit/i }));
      expect(focusOrbitalSpy).toHaveBeenCalledWith(expect.objectContaining({ id: 'iss' }));

      fireEvent.click(screen.getByRole('button', { name: /Sub-Satellite Pt/i }));
      expect(flySubSatSpy).toHaveBeenCalledWith(expect.objectContaining({ id: 'iss' }));

      // Switch to Tiangong tab
      fireEvent.click(screen.getByRole('button', { name: 'Tiangong' }));
      expect(screen.getByText('NORAD #48274')).toBeInTheDocument();
      expect(screen.getByText('390 km')).toBeInTheDocument();
    });
  });
});
