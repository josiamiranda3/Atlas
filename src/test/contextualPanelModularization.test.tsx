// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import '@testing-library/jest-dom/vitest';
import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { ContextualPanel } from '@/components/panels/ContextualPanel';
import { useLocationStore } from '@/stores/locationStore';
import { useGeographicSelectionStore } from '@/stores/useGeographicSelectionStore';
import { useEventsStore } from '@/stores/eventsStore';
import { useExplorerStore } from '@/stores/explorerStore';
import { useJournalStore } from '@/stores/journalStore';
import { useMarkerStore, MarkerItem } from '@/stores/useMarkerStore';
import { usePreferencesStore } from '@/stores/preferencesStore';
import { useWeatherStore } from '@/stores/weatherStore';
import { CameraNavigationService } from '@/core/services/cameraNavigationService';
import { ContinentNavigationService } from '@/core/services/continentNavigationService';
import * as weatherAdapter from '@/data-access/weather/openMeteoAdapter';
import { ContinentGeometry } from '@/data-access/geography/continentDataset';
import { AdministrativeRegion } from '@/data-access/geography/administrativeDataset';
import { CountryRecord, GeoLocation } from '@/types/geospatial';
import { NaturalEvent } from '@/types/events';
import { GeographicSearchResult } from '@/types/search';

describe('ATLAS EARTH — Phase 2: ContextualPanel Modularization & Context Preservation', () => {
  const mockWriteText = vi.fn().mockResolvedValue(undefined);
  const mockAddBookmark = vi.fn().mockResolvedValue({ id: 'bm_mock' });

  const sampleContinent: ContinentGeometry = {
    id: 'south_america',
    name: 'South America',
    localizedName: 'América do Sul',
    source: 'Natural Earth',
    sourceVersion: 'v5.1.1',
    description: 'Southern continent of the Americas.',
    bounds: { west: -81.3, south: -56.0, east: -34.8, north: 12.5 },
    areaKm2: 17840000,
    majorIslands: ['Falkland Islands', 'Galápagos Islands'],
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [-81.3, -56.0],
          [-34.8, -56.0],
          [-34.8, 12.5],
          [-81.3, 12.5],
          [-81.3, -56.0],
        ],
      ],
    },
  };

  const sampleEvent: NaturalEvent = {
    id: 'usgs_ev_1',
    title: 'M 6.5 - Offshore Chile',
    category: 'earthquakes',
    categoryLabel: 'Earthquake (USGS)',
    geometryType: 'Point',
    coordinates: { latitude: -33.45, longitude: -71.8 },
    magnitude: 6.5,
    magnitudeUnit: 'Mw',
    depthKm: 28,
    occurredAt: '2026-06-01T12:00:00Z',
    status: 'active',
    description: 'Strong offshore seismic event.',
    sourceUrl: 'https://earthquake.usgs.gov/earthquakes/eventpage/ev1',
    source: { provider: 'USGS', sourceUrl: 'https://earthquake.usgs.gov', retrievedAt: '2026-06-01T12:05:00Z' },
  };

  const sampleRegion: AdministrativeRegion = {
    id: 'br_ba',
    name: 'Bahia',
    code: 'BR-BA',
    countryId: 'country_br',
    type: 'state',
    countryCode: 'BR',
    countryName: 'Brazil',
    capital: 'Salvador',
    population: 14141626,
    areaKm2: 564760,
    centroid: { latitude: -12.9714, longitude: -38.5014 },
    bounds: { west: -46.6, south: -18.3, east: -37.3, north: -8.5 },
    description: 'Northeastern Brazilian coastal state.',
    aliases: ['BA'],
    source: { provider: 'Natural Earth', sourceUrl: 'https://www.naturalearthdata.com/', retrievedAt: '2026-01-15T00:00:00Z' },
  };

  const sampleCity: GeographicSearchResult = {
    id: 'city_salvador',
    name: 'Salvador',
    displayName: 'Salvador, Bahia, Brazil',
    type: 'city',
    latitude: -12.9714,
    longitude: -38.5014,
    countryCode: 'BR',
    countryName: 'Brazil',
    admin1: 'Bahia',
    score: 1,
    source: { provider: 'Nominatim', sourceUrl: 'https://nominatim.openstreetmap.org/', retrievedAt: '2026-01-15T00:00:00Z' },
  };

  const sampleCountry: CountryRecord = {
    id: 'country_jp',
    name: 'Japan',
    namePt: 'Japão',
    officialName: 'Japan',
    iso2: 'JP',
    iso3: 'JPN',
    continent: 'Asia',
    capital: 'Tokyo',
    population: 125000000,
    areaKm2: 377975,
    centroid: { latitude: 36.2048, longitude: 138.2529 },
    bounds: { west: 122.9, south: 24.0, east: 153.9, north: 45.5 },
    description: 'East Asian island nation.',
    aliases: ['Nippon'],
    source: { provider: 'Natural Earth', sourceUrl: 'https://www.naturalearthdata.com/', retrievedAt: '2026-01-15T00:00:00Z' },
  };

  const sampleMarker: MarkerItem = {
    id: 'custom_pin_1',
    label: 'Observatory Basecamp',
    category: 'custom_marker',
    latitude: -22.9068,
    longitude: -43.1729,
    altitude: 10,
    visible: true,
    color: '#00E5FF',
    createdAt: '2026-05-10T10:00:00Z',
  };

  const sampleLocation: GeoLocation = {
    id: 'mariana_trench',
    name: 'Mariana Trench',
    displayName: 'Mariana Trench',
    latitude: 11.3733,
    longitude: 142.5917,
    category: 'trench',
    countryName: 'Western Pacific',
  };

  beforeEach(() => {
    vi.clearAllMocks();

    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: mockWriteText },
      configurable: true,
    });

    usePreferencesStore.setState({ language: 'en' });
    useLocationStore.setState({
      selectedLocation: null,
      selectedCountry: null,
      isContextPanelOpen: false,
    });
    useGeographicSelectionStore.setState({
      selectedContinent: null,
      selectedCountry: null,
      selectedRegion: null,
      selectedCity: null,
      selectedFeature: null,
      selectedMarker: null,
      selectedLocationMarker: null,
      isContextPanelOpen: false,
    });
    useEventsStore.setState({ selectedEvent: null });
    useMarkerStore.setState({ markers: [] });
    useJournalStore.setState({ addBookmark: mockAddBookmark as any });
    useExplorerStore.setState({ activeModule: 'explore' });
    useWeatherStore.setState({
      targetLocation: null,
      selectedObservation: null,
      forecastData: null,
      isLoading: false,
    });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders nothing when no contextual selection is active', () => {
    const { container } = render(<ContextualPanel />);
    expect(container.firstChild).toBeNull();
  });

  it('renders nothing when isContextPanelOpen is true but all selection objects are null', () => {
    useLocationStore.setState({ isContextPanelOpen: true });
    const { container } = render(<ContextualPanel />);
    expect(container.firstChild).toBeNull();
  });

  describe('1. Continent Context', () => {
    it('renders continent details, bounds, islands, and executes Frame & Clear actions', () => {
      const flySpy = vi.spyOn(ContinentNavigationService, 'flyToContinent').mockImplementation(() => ({} as any));
      const clearSpy = vi.spyOn(ContinentNavigationService, 'clearContinentHighlight').mockImplementation(() => {});

      useGeographicSelectionStore.setState({ selectedContinent: sampleContinent });
      render(<ContextualPanel />);

      expect(screen.getByRole('complementary', { name: 'Continent Details' })).toBeInTheDocument();
      expect(screen.getByText('South America')).toBeInTheDocument();
      expect(screen.getByText('v5.1.1')).toBeInTheDocument();
      expect(screen.getByText('Falkland Islands')).toBeInTheDocument();
      expect(screen.getByText('Galápagos Islands')).toBeInTheDocument();
      expect(screen.getByText('North: 12.50°')).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: /Frame Continent/i }));
      expect(flySpy).toHaveBeenCalledWith('south_america');

      fireEvent.click(screen.getByRole('button', { name: /Clear/i }));
      expect(clearSpy).toHaveBeenCalledTimes(1);
      expect(useGeographicSelectionStore.getState().selectedContinent).toBeNull();
    });

    it('renders localized Portuguese title and hides majorIslands block when omitted', () => {
      usePreferencesStore.setState({ language: 'pt-BR' });
      useGeographicSelectionStore.setState({
        selectedContinent: { ...sampleContinent, majorIslands: undefined, sourceVersion: undefined },
      });

      render(<ContextualPanel />);
      expect(screen.getByText('Continente Global')).toBeInTheDocument();
      expect(screen.getByText('América do Sul')).toBeInTheDocument();
      expect(screen.getByText('Natural Earth')).toBeInTheDocument();
      expect(screen.queryByText(/Framed Islands/i)).not.toBeInTheDocument();
    });
  });

  describe('2. Natural Event Context', () => {
    it('renders event metrics, coordinates, external link, flyTo, and journal bookmark callbacks', async () => {
      const flySpy = vi.spyOn(CameraNavigationService, 'flyToExactLocation').mockImplementation(() => ({} as any));

      useEventsStore.setState({ selectedEvent: sampleEvent });
      render(<ContextualPanel />);

      expect(screen.getByRole('complementary', { name: 'Natural Event Details' })).toBeInTheDocument();
      expect(screen.getByText('M 6.5 - Offshore Chile')).toBeInTheDocument();
      expect(screen.getByText('6.5')).toBeInTheDocument();
      expect(screen.getByText('28')).toBeInTheDocument();
      expect(screen.getByText('-33.4500°, -71.8000°')).toBeInTheDocument();

      const sourceLink = screen.getByTitle('Source Documentation');
      expect(sourceLink).toHaveAttribute('href', sampleEvent.sourceUrl);

      fireEvent.click(screen.getByRole('button', { name: /Fly To/i }));
      expect(flySpy).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'usgs_ev_1',
          latitude: -33.45,
          longitude: -71.8,
          category: 'earthquakes',
        })
      );

      fireEvent.click(screen.getByRole('button', { name: 'Save to Journal' }));
      await waitFor(() => {
        expect(mockAddBookmark).toHaveBeenCalledWith(
          expect.objectContaining({
            title: 'M 6.5 - Offshore Chile',
            category: 'observation',
          })
        );
      });
    });

    it('handles event with missing optional magnitude, depthKm, description, and sourceUrl safely', () => {
      const minimalEvent: NaturalEvent = {
        ...sampleEvent,
        magnitude: undefined,
        depthKm: undefined,
        description: undefined,
        sourceUrl: undefined,
      };
      useEventsStore.setState({ selectedEvent: minimalEvent });
      render(<ContextualPanel />);

      expect(screen.getByText('M 6.5 - Offshore Chile')).toBeInTheDocument();
      expect(screen.queryByTitle('Source Documentation')).not.toBeInTheDocument();
      expect(screen.queryByText('kilometers')).not.toBeInTheDocument();
    });
  });

  describe('3. Administrative Region Context', () => {
    it('renders region metadata, WGS84 extent, copy coords, flyToRegion, and saves bookmark + marker', async () => {
      const flySpy = vi.spyOn(CameraNavigationService, 'flyToRegion').mockImplementation(() => ({} as any));

      useGeographicSelectionStore.setState({ selectedRegion: sampleRegion });
      render(<ContextualPanel />);

      expect(screen.getByRole('complementary', { name: 'Administrative Region Details' })).toBeInTheDocument();
      expect(screen.getByText('Bahia')).toBeInTheDocument();
      expect(screen.getByText('Salvador')).toBeInTheDocument();
      expect(screen.getByText('BR-BA')).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Copy coordinates' }));
      expect(mockWriteText).toHaveBeenCalledWith('-12.97140, -38.50140');

      fireEvent.click(screen.getByRole('button', { name: /Fit Territory/i }));
      expect(flySpy).toHaveBeenCalledWith(sampleRegion);

      fireEvent.click(screen.getByRole('button', { name: 'Save to Journal' }));
      await waitFor(() => {
        expect(mockAddBookmark).toHaveBeenCalledTimes(1);
      });
      expect(useMarkerStore.getState().markers.some((m) => m.id === 'saved_reg_br_ba')).toBe(true);
    });
  });

  describe('4. City Context & Weather Dispatch', () => {
    it('renders city details and dispatches flyToCity, weather fetch (with loading state), and bookmark', async () => {
      const flySpy = vi.spyOn(CameraNavigationService, 'flyToCity').mockImplementation(() => ({} as any));
      const mockWeatherResponse = {
        locationName: 'Salvador',
        latitude: -12.9714,
        longitude: -38.5014,
        current: {
          temperature: 28,
          apparentTemperature: 30,
          humidity: 72,
          windSpeed: 15,
          windDirection: 120,
          precipitation: 0,
          pressure: 1013,
          cloudCover: 20,
          weatherCode: 1,
          weatherDescription: 'Mainly clear',
          isDay: true,
          timestamp: '2026-06-01T12:00:00Z',
        },
        hourly: [],
        daily: [],
        source: { provider: 'Open-Meteo', sourceUrl: '', retrievedAt: '' },
      };
      const weatherSpy = vi
        .spyOn(weatherAdapter, 'fetchWeatherForLocation')
        .mockResolvedValue(mockWeatherResponse as any);

      useGeographicSelectionStore.setState({ selectedCity: sampleCity });
      render(<ContextualPanel />);

      expect(screen.getByRole('complementary', { name: 'City Details' })).toBeInTheDocument();
      expect(screen.getByText('Salvador')).toBeInTheDocument();
      expect(screen.getByText('Bahia, Brazil')).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: /Fly To City/i }));
      expect(flySpy).toHaveBeenCalledWith(sampleCity);

      fireEvent.click(screen.getByRole('button', { name: /Weather/i }));
      expect(useExplorerStore.getState().activeModule).toBe('weather');
      expect(weatherSpy).toHaveBeenCalledWith(-12.9714, -38.5014, 'Salvador');

      await waitFor(() => {
        expect(useWeatherStore.getState().isLoading).toBe(false);
        expect(useWeatherStore.getState().selectedObservation?.temperature).toBe(28);
      });
    });

    it('clears weather loading state gracefully if fetchWeatherForLocation rejects', async () => {
      vi.spyOn(weatherAdapter, 'fetchWeatherForLocation').mockRejectedValue(new Error('Network error'));

      useGeographicSelectionStore.setState({
        selectedCity: { ...sampleCity, admin1: undefined },
      });
      render(<ContextualPanel />);

      fireEvent.click(screen.getByRole('button', { name: /Weather/i }));
      await waitFor(() => {
        expect(useWeatherStore.getState().isLoading).toBe(false);
      });
    });
  });

  describe('5. Country Context', () => {
    it('renders country details from either geographicSelectionStore or locationStore fallback', async () => {
      const flySpy = vi.spyOn(CameraNavigationService, 'flyToCountry').mockImplementation(() => ({} as any));
      useLocationStore.setState({ selectedCountry: sampleCountry });

      render(<ContextualPanel />);

      expect(screen.getByRole('complementary', { name: 'Country Territorial Details' })).toBeInTheDocument();
      expect(screen.getByText('Japan')).toBeInTheDocument();
      expect(screen.getByText('Tokyo')).toBeInTheDocument();
      expect(screen.getByText('Country · JP / JPN')).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: /Fit Country Bounds/i }));
      expect(flySpy).toHaveBeenCalledWith(sampleCountry);

      fireEvent.click(screen.getByRole('button', { name: 'Save to Journal' }));
      await waitFor(() => {
        expect(mockAddBookmark).toHaveBeenCalledWith(
          expect.objectContaining({ title: 'Japan (JP)' })
        );
      });
    });
  });

  describe('6. Smart Marker & Generic Location Contexts', () => {
    it('renders smart marker details and focuses exact location on click', () => {
      const flySpy = vi.spyOn(CameraNavigationService, 'flyToExactLocation').mockImplementation(() => ({} as any));
      useGeographicSelectionStore.setState({ selectedMarker: sampleMarker });

      render(<ContextualPanel />);
      expect(screen.getByRole('complementary', { name: 'Location Marker Details' })).toBeInTheDocument();
      expect(screen.getByText('Observatory Basecamp')).toBeInTheDocument();
      expect(screen.getByText('-22.9068°, -43.1729°')).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: /Focus Marker/i }));
      expect(flySpy).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'custom_pin_1',
          latitude: -22.9068,
          longitude: -43.1729,
        })
      );
    });

    it('renders generic GeoLocation fallback and handles close/dismissal completely', () => {
      const flySpy = vi.spyOn(CameraNavigationService, 'flyToFeature').mockImplementation(() => ({} as any));
      useLocationStore.setState({ selectedLocation: sampleLocation, isContextPanelOpen: true });

      render(<ContextualPanel />);
      expect(screen.getByRole('complementary', { name: 'Geographic Location Details' })).toBeInTheDocument();
      expect(screen.getByText('Mariana Trench')).toBeInTheDocument();
      expect(screen.getByText('Western Pacific')).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: /Fly To/i }));
      expect(flySpy).toHaveBeenCalledWith(sampleLocation);

      fireEvent.click(screen.getByRole('button', { name: 'Close panel' }));
      expect(useLocationStore.getState().selectedLocation).toBeNull();
      expect(useLocationStore.getState().isContextPanelOpen).toBe(false);
    });
  });

  describe('7. Strict Selection Precedence', () => {
    it('prioritizes continent > event > region > city > country > marker > location', () => {
      useLocationStore.setState({ selectedLocation: sampleLocation });
      useGeographicSelectionStore.setState({
        selectedContinent: sampleContinent,
        selectedRegion: sampleRegion,
        selectedCity: sampleCity,
        selectedCountry: sampleCountry,
        selectedMarker: sampleMarker,
      });
      useEventsStore.setState({ selectedEvent: sampleEvent });

      const { rerender } = render(<ContextualPanel />);
      expect(screen.getByRole('complementary', { name: 'Continent Details' })).toBeInTheDocument();

      useGeographicSelectionStore.setState({ selectedContinent: null });
      rerender(<ContextualPanel />);
      expect(screen.getByRole('complementary', { name: 'Natural Event Details' })).toBeInTheDocument();

      useEventsStore.setState({ selectedEvent: null });
      rerender(<ContextualPanel />);
      expect(screen.getByRole('complementary', { name: 'Administrative Region Details' })).toBeInTheDocument();

      useGeographicSelectionStore.setState({ selectedRegion: null });
      rerender(<ContextualPanel />);
      expect(screen.getByRole('complementary', { name: 'City Details' })).toBeInTheDocument();

      useGeographicSelectionStore.setState({ selectedCity: null });
      rerender(<ContextualPanel />);
      expect(screen.getByRole('complementary', { name: 'Country Territorial Details' })).toBeInTheDocument();

      useGeographicSelectionStore.setState({ selectedCountry: null });
      rerender(<ContextualPanel />);
      expect(screen.getByRole('complementary', { name: 'Location Marker Details' })).toBeInTheDocument();

      useGeographicSelectionStore.setState({ selectedMarker: null });
      rerender(<ContextualPanel />);
      expect(screen.getByRole('complementary', { name: 'Geographic Location Details' })).toBeInTheDocument();
    });
  });
});
