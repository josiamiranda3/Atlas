export type SupportedLanguage = 'pt-BR' | 'en';

export interface TranslationDictionary {
  app: {
    title: string;
    tagline: string;
    subheading: string;
    loadingGlobe: string;
    errorLoading: string;
    fallbackEllipsoid: string;
  };
  navigation: {
    planet: string;
    satellite: string;
    weather: string;
    events: string;
    oceans: string;
    space: string;
    discover: string;
    timeline: string;
    measure: string;
    journal: string;
    settings: string;
    search: string;
    quickFly: string;
    layers: string;
  };
  telemetry: {
    lat: string;
    lon: string;
    altitude: string;
    heading: string;
    pitch: string;
    scale: string;
    projection: string;
    fps: string;
    provider: string;
  };
  modules: {
    planetExplorer: {
      title: string;
      desc: string;
      dayNightLighting: string;
      showAtmosphere: string;
      showStars: string;
      resetCamera: string;
      flyToContinent: string;
      lightingMode: string;
    };
    satelliteVision: {
      title: string;
      desc: string;
      activeLayers: string;
      opacity: string;
      selectDate: string;
      compareHistorical: string;
      attributionNotice: string;
      gibsRealtime: string;
    };
    weatherClimate: {
      title: string;
      desc: string;
      searchLocation: string;
      clickMapInspect: string;
      temperature: string;
      feelsLike: string;
      humidity: string;
      windSpeed: string;
      windDirection: string;
      pressure: string;
      cloudCover: string;
      precipitation: string;
      sevenDayForecast: string;
      updatedAt: string;
    };
    naturalEvents: {
      title: string;
      desc: string;
      earthquakes: string;
      wildfires: string;
      severeStorms: string;
      volcanoes: string;
      magnitude: string;
      depth: string;
      timeWindow: string;
      past24h: string;
      past7days: string;
      past30days: string;
      eventCount: string;
      flyToEvent: string;
    };
    oceanExplorer: {
      title: string;
      desc: string;
      trenches: string;
      oceanBasins: string;
      depthMeters: string;
      bathymetryInfo: string;
      marineFeatures: string;
    };
    spaceObservatory: {
      title: string;
      desc: string;
      issTracker: string;
      realtimeCoords: string;
      orbitalSpeed: string;
      altitudeKm: string;
      satellites: string;
      groundTrack: string;
    };
    geographicDiscovery: {
      title: string;
      desc: string;
      countries: string;
      mountains: string;
      rivers: string;
      deserts: string;
      population: string;
      area: string;
      capital: string;
      continent: string;
    };
    earthTimeline: {
      title: string;
      desc: string;
      dateScrubber: string;
      selectYear: string;
      comparePeriods: string;
      glacierShrink: string;
      lakeAral: string;
      amazonDeforestation: string;
    };
    measurementLab: {
      title: string;
      desc: string;
      distanceTool: string;
      areaTool: string;
      clickGlobeToAddPoints: string;
      totalDistance: string;
      totalArea: string;
      pointsCount: string;
      clearMeasurements: string;
      exportGeoJson: string;
      geodesicNote: string;
    };
    explorationJournal: {
      title: string;
      desc: string;
      saveCurrentView: string;
      savedLocations: string;
      noEntries: string;
      entryTitle: string;
      entryNotes: string;
      tags: string;
      delete: string;
      flyTo: string;
      exportJson: string;
      importJson: string;
    };
  };
  common: {
    close: string;
    cancel: string;
    save: string;
    loading: string;
    error: string;
    retry: string;
    searchPlaceholder: string;
    noResults: string;
    source: string;
    details: string;
    language: string;
    units: string;
    metric: string;
    imperial: string;
    performance: string;
    highQuality: string;
    balanced: string;
    powerSaver: string;
  };
}
