import { GeoLocation } from '@/types/geospatial';
import { GLOBAL_COUNTRIES } from './countryDataset';
import { countryRecordToGeoLocation } from '@/core/services/unifiedSearchService';

export const VERIFIED_COUNTRIES: GeoLocation[] = GLOBAL_COUNTRIES.map(countryRecordToGeoLocation);

export const VERIFIED_MOUNTAINS: GeoLocation[] = [
  {
    id: 'mount_everest',
    name: 'Mount Everest (Sagarmatha / Chomolungma)',
    displayName: 'Mount Everest (8,848.86 m)',
    latitude: 27.9881,
    longitude: 86.925,
    altitude: 40000,
    category: 'mountain',
    continent: 'Asia',
    countryName: 'Nepal / China',
    description: 'Highest mountain above sea level on Earth, located in the Mahalangur Himal sub-range of the Himalayas.',
    source: {
      provider: 'Survey of Nepal & Survey of China',
      sourceUrl: 'https://www.nationalgeographic.com/',
      retrievedAt: new Date().toISOString(),
    },
  },
  {
    id: 'aconcagua',
    name: 'Aconcagua',
    displayName: 'Aconcagua (6,961 m)',
    latitude: -32.6532,
    longitude: -70.0109,
    altitude: 45000,
    category: 'mountain',
    continent: 'South America',
    countryName: 'Argentina',
    description: 'Highest peak in the Americas and highest outside Asia, situated in the Principal Cordillera of the Andes.',
  },
  {
    id: 'kilimanjaro',
    name: 'Mount Kilimanjaro',
    displayName: 'Mount Kilimanjaro (5,895 m)',
    latitude: -3.0674,
    longitude: 37.3556,
    altitude: 35000,
    category: 'mountain',
    continent: 'Africa',
    countryName: 'Tanzania',
    description: 'Dormant stratovolcano and highest single free-standing mountain above sea level in the world.',
  },
  {
    id: 'denali',
    name: 'Denali (Mount McKinley)',
    displayName: 'Denali (6,190 m)',
    latitude: 63.0692,
    longitude: -151.007,
    altitude: 40000,
    category: 'mountain',
    continent: 'North America',
    countryName: 'United States',
    description: 'Highest mountain peak in North America, with the third most prominent and third most isolated summit on Earth.',
  },
  {
    id: 'mont_blanc',
    name: 'Mont Blanc',
    displayName: 'Mont Blanc (4,809 m)',
    latitude: 45.8326,
    longitude: 6.8652,
    altitude: 30000,
    category: 'mountain',
    continent: 'Europe',
    countryName: 'France / Italy',
    description: 'Highest peak in the Alps and Western Europe, rising above the Chamonix and Courmayeur valleys.',
  },
];

export const VERIFIED_RIVERS: GeoLocation[] = [
  {
    id: 'amazon_river',
    name: 'Amazon River',
    displayName: 'Amazon River (Discharge: ~209,000 m³/s)',
    latitude: -3.119,
    longitude: -60.0217,
    altitude: 350000,
    category: 'river',
    continent: 'South America',
    countryName: 'Brazil / Peru / Colombia',
    description: 'Largest river by discharge volume of water in the world, responsible for roughly 20% of the Earth’s freshwater discharge into oceans.',
  },
  {
    id: 'nile_river',
    name: 'Nile River',
    displayName: 'Nile River (Length: ~6,650 km)',
    latitude: 29.85,
    longitude: 31.25,
    altitude: 400000,
    category: 'river',
    continent: 'Africa',
    countryName: 'Egypt / Sudan / Uganda',
    description: 'Major north-flowing river in northeastern Africa that historically nourished ancient Egyptian civilization.',
  },
  {
    id: 'yangtze_river',
    name: 'Yangtze River (Chang Jiang)',
    displayName: 'Yangtze River (Length: ~6,300 km)',
    latitude: 31.23,
    longitude: 121.47,
    altitude: 350000,
    category: 'river',
    continent: 'Asia',
    countryName: 'China',
    description: 'Longest river in Asia and the third-longest in the world, completely within China.',
  },
];

export const VERIFIED_DESERTS: GeoLocation[] = [
  {
    id: 'sahara_desert',
    name: 'Sahara Desert',
    displayName: 'Sahara Desert (Area: ~9.2M km²)',
    latitude: 23.4162,
    longitude: 25.6628,
    altitude: 3000000,
    category: 'landmark',
    continent: 'Africa',
    description: 'Largest hot desert in the world, covering most of North Africa comparable in size to the United States or China.',
  },
  {
    id: 'atacama_desert',
    name: 'Atacama Desert',
    displayName: 'Atacama Desert (Hyper-arid plateaus)',
    latitude: -23.8634,
    longitude: -69.1328,
    altitude: 500000,
    category: 'landmark',
    continent: 'South America',
    countryName: 'Chile',
    description: 'Non-polar desert with extreme hyper-aridity, hosting major astronomical observatories due to cloudless skies.',
  },
  {
    id: 'gobi_desert',
    name: 'Gobi Desert',
    displayName: 'Gobi Desert (Area: ~1.3M km²)',
    latitude: 42.59,
    longitude: 105.18,
    altitude: 1800000,
    category: 'landmark',
    continent: 'Asia',
    countryName: 'Mongolia / China',
    description: 'Vast, arid region in northern China and southern Mongolia, characterized by cold winter dunes and historical Silk Road paths.',
  },
];

export const ALL_VERIFIED_FEATURES: GeoLocation[] = [
  ...VERIFIED_COUNTRIES,
  ...VERIFIED_MOUNTAINS,
  ...VERIFIED_RIVERS,
  ...VERIFIED_DESERTS,
];

export function searchVerifiedLocations(query: string): GeoLocation[] {
  if (!query || query.trim().length === 0) return [];
  const q = query.toLowerCase().trim();

  // Coordinate search test: e.g. " -15.79, -47.89 "
  const coordRegex = /^(-?\d+(\.\d+)?)[,\s]+(-?\d+(\.\d+)?)$/;
  const match = q.match(coordRegex);
  if (match) {
    const lat = parseFloat(match[1]);
    const lon = parseFloat(match[3]);
    if (lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180) {
      return [
        {
          id: `coord_${lat}_${lon}`,
          name: `Coordinates (${lat.toFixed(4)}, ${lon.toFixed(4)})`,
          displayName: `Custom Position: ${lat.toFixed(4)}°, ${lon.toFixed(4)}°`,
          latitude: lat,
          longitude: lon,
          altitude: 250000,
          category: 'custom',
          description: 'Custom coordinates entered via global search interface.',
        },
      ];
    }
  }

  return ALL_VERIFIED_FEATURES.filter((f) =>
    f.name.toLowerCase().includes(q) ||
    f.countryName?.toLowerCase().includes(q) ||
    f.continent?.toLowerCase().includes(q) ||
    f.capital?.toLowerCase().includes(q)
  );
}
