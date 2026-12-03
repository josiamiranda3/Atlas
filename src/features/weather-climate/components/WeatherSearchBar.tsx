import React from 'react';
import { Search, Globe, MapPin } from 'lucide-react';
import { WeatherSearchItem } from '../types/weatherClimate.types';

interface WeatherSearchBarProps {
  searchVal: string;
  onSearchChange: (value: string) => void;
  placeholder: string;
  isSearching: boolean;
  searchResults: WeatherSearchItem[];
  onSelectItem: (item: WeatherSearchItem) => void;
}

export const WeatherSearchBar: React.FC<WeatherSearchBarProps> = ({
  searchVal,
  onSearchChange,
  placeholder,
  isSearching,
  searchResults,
  onSelectItem,
}) => {
  return (
    <div className="relative">
      <div className="flex items-center px-3 py-2 rounded-lg bg-[#080F1E]/85 border border-[#2A3C58] focus-within:border-[#F5B942]/70 transition-colors">
        <Search className="w-3.5 h-3.5 text-[#64748B] mr-2 shrink-0" />
        <input
          type="text"
          value={searchVal}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={placeholder}
          className="w-full bg-transparent text-xs text-[#DCE6F2] placeholder-[#64748B] focus:outline-none"
        />
        {isSearching && (
          <span className="text-[10px] text-[#F5B942] font-mono">...</span>
        )}
      </div>

      {searchResults.length > 0 && (
        <div className="absolute top-full mt-1.5 left-0 right-0 z-50 rounded-xl bg-[#101B2D] border border-[#2A3C58] shadow-2xl shadow-black/65 overflow-hidden divide-y divide-[#2A3C58]/60 max-h-64 overflow-y-auto">
          {searchResults.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectItem(item)}
              className="w-full px-3 py-2.5 text-left text-xs text-[#DCE6F2] hover:bg-[#1C2C46] hover:text-[#F5B942] flex items-center justify-between transition-colors group cursor-pointer focus-visible:outline-none focus-visible:bg-[#1C2C46]"
            >
              <div className="flex items-center gap-2 min-w-0">
                {item.type === 'country' ? (
                  <Globe className="w-3.5 h-3.5 text-[#A78BFA] shrink-0" />
                ) : (
                  <MapPin className="w-3.5 h-3.5 text-[#F5B942] shrink-0" />
                )}
                <div className="truncate">
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold text-[#DCE6F2] group-hover:text-[#F5B942]">
                      {item.name}
                    </span>
                    {item.type === 'country' && item.countryCode && (
                      <span className="text-[10px] font-mono text-[#C4B5FD] font-semibold">
                        [{item.countryCode}]
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] text-[#94A3B8] block truncate">
                    {item.subtitle}
                  </span>
                </div>
              </div>
              <span className="text-[10px] text-[#64748B] font-mono tabular-nums shrink-0 ml-2">
                {item.latitude.toFixed(1)}°, {item.longitude.toFixed(1)}°
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
