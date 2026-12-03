import React, { useState, useEffect, useRef } from 'react';
import { Search, X, MapPin, Globe, Mountain, Droplets, Navigation, Building2, Landmark } from 'lucide-react';
import { useLocationStore } from '@/stores/locationStore';
import { usePreferencesStore } from '@/stores/preferencesStore';
import { useGeographicSelectionStore } from '@/stores/useGeographicSelectionStore';
import { useMarkerStore } from '@/stores/useMarkerStore';
import { searchGeographic } from '@/core/services/unifiedSearchService';
import { getCountryByCode } from '@/core/services/countryBoundsService';
import { getAdministrativeRegionByCode } from '@/data-access/geography/administrativeDataset';
import { CameraNavigationService } from '@/core/services/cameraNavigationService';
import { GeographicSearchResult } from '@/types/search';
import { translations } from '@/core/config/i18n';

export const SearchModal: React.FC = () => {
  const { isSearchModalOpen, setIsSearchModalOpen, setSelectedLocation, setSelectedCountry } = useLocationStore();
  const { setSelectedCountry: setGeoSelectedCountry, setSelectedRegion, setSelectedCity } = useGeographicSelectionStore();
  const { addMarker } = useMarkerStore();
  const { language } = usePreferencesStore();
  const t = translations[language];

  const [inputVal, setInputVal] = useState('');
  const [results, setResults] = useState<GeographicSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isSearchModalOpen) {
      const focusTimer = setTimeout(() => inputRef.current?.focus(), 50);
      return () => clearTimeout(focusTimer);
    }
    setInputVal('');
    setResults([]);
    setIsSearching(false);
  }, [isSearchModalOpen]);

  // Handle Escape and Cmd/Ctrl+K keys
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isSearchModalOpen) {
        setIsSearchModalOpen(false);
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchModalOpen(!isSearchModalOpen);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSearchModalOpen, setIsSearchModalOpen]);

  // Debounced search with AbortController cancellation for stale requests
  useEffect(() => {
    if (!inputVal || inputVal.trim().length === 0) {
      setResults([]);
      setIsSearching(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const output = await searchGeographic(inputVal, { signal: controller.signal });
        if (!controller.signal.aborted) {
          setResults(output.results);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          console.warn('Search failed:', err);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsSearching(false);
        }
      }
    }, 200);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [inputVal]);

  if (!isSearchModalOpen) return null;

  const handleSelect = (result: GeographicSearchResult) => {
    if (result.type === 'country') {
      const code = result.countryCode || result.id.replace('country_', '');
      const countryRecord = getCountryByCode(code);

      if (countryRecord) {
        setSelectedLocation(null);
        setSelectedCountry(countryRecord);
        setGeoSelectedCountry(countryRecord);
        useLocationStore.getState().setIsContextPanelOpen(true);
        CameraNavigationService.flyToCountry(countryRecord);
        setIsSearchModalOpen(false);
        return;
      }
    }

    if (result.type === 'state' || result.type === 'province' || result.type === 'administrative') {
      const region =
        getAdministrativeRegionByCode(result.id.replace('admin_region_', '').replace('admin_', '')) ||
        getAdministrativeRegionByCode(result.name);

      if (region) {
        setSelectedRegion(region);
        if (region.countryCode) {
          const parent = getCountryByCode(region.countryCode);
          if (parent) setSelectedCountry(parent);
        }
        CameraNavigationService.flyToRegion(region);
        useLocationStore.getState().setIsContextPanelOpen(true);
        setIsSearchModalOpen(false);
        return;
      }
    }

    if (result.type === 'city') {
      setSelectedCity(result);
      setSelectedCountry(null);
      setSelectedLocation({
        id: result.id,
        name: result.name,
        displayName: result.displayName,
        latitude: result.latitude,
        longitude: result.longitude,
        countryCode: result.countryCode,
        countryName: result.countryName,
        category: 'city',
        source: result.source,
      });

      // Add smart persistent location marker
      addMarker({
        id: `marker_${result.id}`,
        label: result.name,
        category: 'search_result',
        latitude: result.latitude,
        longitude: result.longitude,
        altitude: result.altitude || 0,
        visible: true,
        isTemporary: true,
        color: '#00E5FF',
        metadata: {
          countryCode: result.countryCode,
          countryName: result.countryName,
          adminArea: result.admin1,
          score: result.score,
        },
      });

      CameraNavigationService.flyToCity(result);
      useLocationStore.getState().setIsContextPanelOpen(true);
      setIsSearchModalOpen(false);
      return;
    }

    // Coordinates or Geographic Features
    setSelectedLocation({
      id: result.id,
      name: result.name,
      displayName: result.displayName,
      latitude: result.latitude,
      longitude: result.longitude,
      altitude: result.altitude,
      category: 'custom',
      bounds: result.bounds,
      source: result.source,
    });

    addMarker({
      id: `marker_${result.id}`,
      label: result.name,
      category: result.type === 'coordinates' ? 'custom_marker' : 'discovery',
      latitude: result.latitude,
      longitude: result.longitude,
      altitude: result.altitude || 0,
      visible: true,
      isTemporary: true,
      color: '#00E5FF',
    });

    if (result.bounds) {
      CameraNavigationService.fitGeometryBounds(result.bounds);
    } else {
      CameraNavigationService.flyToCoordinates(result.latitude, result.longitude, result.altitude || 100000);
    }

    useLocationStore.getState().setIsContextPanelOpen(true);
    setIsSearchModalOpen(false);
  };

  const getCategoryIcon = (type: string) => {
    switch (type) {
      case 'country':
        return <Globe className="w-3.5 h-3.5 text-[#A78BFA]" />;
      case 'city':
        return <Building2 className="w-3.5 h-3.5 text-[#34D399]" />;
      case 'state':
      case 'province':
      case 'administrative':
        return <Landmark className="w-3.5 h-3.5 text-[#C4B5FD]" />;
      case 'mountain':
        return <Mountain className="w-3.5 h-3.5 text-[#F5B942]" />;
      case 'river':
      case 'lake':
        return <Droplets className="w-3.5 h-3.5 text-[#60A5FA]" />;
      default:
        return <MapPin className="w-3.5 h-3.5 text-[#A78BFA]" />;
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Geographic Search"
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-20 px-4 bg-[#080F1E]/78 backdrop-blur-sm"
    >
      <div className="w-full max-w-xl rounded-xl bg-[#101B2D] border border-[#2A3C58] shadow-2xl shadow-black/65 overflow-hidden flex flex-col">
        <div className="h-px w-full bg-gradient-to-r from-transparent via-[#A78BFA]/55 to-transparent shrink-0" />
        {/* Search Input Bar */}
        <div className="flex items-center px-4 py-3.5 bg-[#152238]/75 border-b border-[#2A3C58]">
          <Search className="w-4 h-4 text-[#A78BFA] mr-3 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            placeholder="Search countries, cities (e.g. Rome, Italy), regions, coordinates..."
            className="w-full bg-transparent text-sm text-[#DCE6F2] placeholder-[#64748B] focus:outline-none"
          />
          {inputVal && (
            <button
              onClick={() => setInputVal('')}
              aria-label="Clear search"
              className="p-1 rounded-md text-[#94A3B8] hover:text-[#DCE6F2] hover:bg-[#1C2C46] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]/60"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={() => setIsSearchModalOpen(false)}
            className="ml-2 px-2 py-1 text-[11px] font-mono text-[#94A3B8] hover:text-[#DCE6F2] rounded-md bg-[#080F1E]/85 border border-[#2A3C58] hover:border-[#A78BFA]/50 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]/60"
          >
            Esc
          </button>
        </div>

        {/* Results List */}
        <div className="max-h-80 overflow-y-auto p-2 divide-y divide-[#2A3C58]/60">
          {isSearching && (
            <div className="py-6 text-center text-xs text-[#94A3B8] font-mono">
              Searching planetary atlas...
            </div>
          )}

          {!isSearching && inputVal && results.length === 0 && (
            <div className="py-6 text-center text-xs text-[#94A3B8]">
              {t.common.noResults}
            </div>
          )}

          {!isSearching && !inputVal && (
            <div className="p-3.5 text-xs text-[#94A3B8] space-y-2.5">
              <p className="text-[11px] font-space font-semibold uppercase tracking-[0.12em] text-[#94A3B8]">
                Try searching for:
              </p>
              <div className="flex flex-wrap gap-1.5 text-[11px] text-[#C4B5FD]">
                {[
                  'Rome, Italy',
                  'Salvador, Bahia, Brazil',
                  'Paris, France',
                  'Tokyo, Japan',
                  'Buenos Aires, Argentina',
                  'California',
                  'Mount Everest',
                  '-15.79, -47.89',
                ].map((tip) => (
                  <button
                    key={tip}
                    onClick={() => setInputVal(tip)}
                    className="px-2.5 py-1 rounded-md bg-[#1C2C46]/70 hover:bg-[#1C2C46] border border-[#2A3C58] hover:border-[#A78BFA]/45 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]/60"
                  >
                    {tip}
                  </button>
                ))}
              </div>
            </div>
          )}

          {results.map((res) => (
            <button
              key={res.id}
              onClick={() => handleSelect(res)}
              className="w-full px-3 py-2.5 rounded-lg flex items-center justify-between hover:bg-[#1C2C46]/70 text-left transition-colors group cursor-pointer focus-visible:outline-none focus-visible:bg-[#1C2C46]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2 rounded-md bg-[#152238] border border-[#2A3C58] group-hover:border-[#A78BFA]/45 shrink-0 transition-colors">
                  {getCategoryIcon(res.type)}
                </div>
                <div className="min-w-0">
                  <h4 className="text-xs font-semibold text-[#DCE6F2] group-hover:text-[#C4B5FD] transition-colors truncate">
                    {res.displayName || res.name}
                  </h4>
                  <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-[11px] text-[#94A3B8] mt-0.5">
                    <span className="text-[#A78BFA] font-semibold uppercase font-mono text-[10px]">
                      {res.type}
                    </span>
                    {res.countryCode && (
                      <>
                        <span>·</span>
                        <span className="font-mono text-[#C4B5FD] font-semibold">[{res.countryCode}]</span>
                      </>
                    )}
                    {res.admin1 && (
                      <>
                        <span>·</span>
                        <span className="text-[#DCE6F2]/90">{res.admin1}</span>
                      </>
                    )}
                    <span>·</span>
                    <span className="font-mono tabular-nums text-[10px]">
                      {res.latitude.toFixed(2)}°, {res.longitude.toFixed(2)}°
                    </span>
                  </div>
                </div>
              </div>

              <Navigation className="w-3.5 h-3.5 text-[#94A3B8] group-hover:text-[#A78BFA] opacity-0 group-hover:opacity-100 transition-all -translate-x-1 group-hover:translate-x-0 shrink-0 ml-2" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
