import { GeographicBounds, DataProvenance } from '@/types/geospatial';

export interface AdministrativeRegion {
  id: string;
  name: string;
  namePt?: string;
  code: string; // ISO 3166-2 (e.g. "BR-BA", "IT-62", "US-NY")
  countryId: string;
  countryCode: string; // ISO 3166-1 alpha-2
  countryName: string;
  type: 'state' | 'province' | 'region' | 'prefecture' | 'governorate' | 'department' | 'capital_district' | 'constituent_country';
  capital: string;
  population: number;
  areaKm2: number;
  bounds: GeographicBounds;
  centroid: { latitude: number; longitude: number };
  aliases: string[];
  description: string;
  polygonCoordinates?: Array<{ latitude: number; longitude: number }>;
  source: DataProvenance;
}

const NATURAL_EARTH_PROVENANCE: DataProvenance = {
  provider: 'Natural Earth Admin 1 — States and Provinces v5.1.2',
  sourceUrl: 'https://www.naturalearthdata.com/',
  retrievedAt: '2026-01-15T00:00:00Z',
  license: 'Public Domain',
  attribution: 'Natural Earth Admin 1 vector map dataset',
};

export const GLOBAL_ADMINISTRATIVE_REGIONS: AdministrativeRegion[] = [
  // 1. Bahia, Brazil [BR-BA]
  {
    id: 'region_br_ba',
    name: 'Bahia',
    namePt: 'Bahia',
    code: 'BR-BA',
    countryId: 'brazil',
    countryCode: 'BR',
    countryName: 'Brazil',
    type: 'state',
    capital: 'Salvador',
    population: 14141626,
    areaKm2: 564733,
    bounds: {
      west: -46.62,
      south: -18.35,
      east: -37.35,
      north: -8.53,
    },
    centroid: { latitude: -12.9714, longitude: -38.5014 }, // Salvador centroid/capital area
    aliases: ['Estado da Bahia', 'State of Bahia', 'BA', 'Bahia State'],
    description: 'Northeastern state of Brazil known for its historic coastline, Afro-Brazilian culture, and capital Salvador.',
    source: NATURAL_EARTH_PROVENANCE,
  },
  // 2. São Paulo, Brazil [BR-SP]
  {
    id: 'region_br_sp',
    name: 'São Paulo',
    namePt: 'São Paulo',
    code: 'BR-SP',
    countryId: 'brazil',
    countryCode: 'BR',
    countryName: 'Brazil',
    type: 'state',
    capital: 'São Paulo',
    population: 44411238,
    areaKm2: 248219,
    bounds: {
      west: -53.11,
      south: -25.31,
      east: -44.16,
      north: -19.78,
    },
    centroid: { latitude: -23.5505, longitude: -46.6333 },
    aliases: ['Estado de São Paulo', 'SP', 'Sao Paulo State'],
    description: 'Brazil’s financial and industrial heartland with the largest population and economy in South America.',
    source: NATURAL_EARTH_PROVENANCE,
  },
  // 3. Rio de Janeiro, Brazil [BR-RJ]
  {
    id: 'region_br_rj',
    name: 'Rio de Janeiro',
    namePt: 'Rio de Janeiro',
    code: 'BR-RJ',
    countryId: 'brazil',
    countryCode: 'BR',
    countryName: 'Brazil',
    type: 'state',
    capital: 'Rio de Janeiro',
    population: 16054524,
    areaKm2: 43780,
    bounds: {
      west: -44.89,
      south: -23.37,
      east: -40.96,
      north: -20.76,
    },
    centroid: { latitude: -22.9068, longitude: -43.1729 },
    aliases: ['Estado do Rio de Janeiro', 'RJ', 'Rio'],
    description: 'Coastal Brazilian state famous for dramatic granite peaks, Guanabara Bay, and cultural heritage.',
    source: NATURAL_EARTH_PROVENANCE,
  },
  // 4. Lazio, Italy [IT-62] (Contains Rome)
  {
    id: 'region_it_62',
    name: 'Lazio',
    namePt: 'Lácio',
    code: 'IT-62',
    countryId: 'italy',
    countryCode: 'IT',
    countryName: 'Italy',
    type: 'region',
    capital: 'Rome',
    population: 5720000,
    areaKm2: 17232,
    bounds: {
      west: 11.45,
      south: 41.22,
      east: 14.03,
      north: 42.84,
    },
    centroid: { latitude: 41.9028, longitude: 12.4964 }, // Rome centroid
    aliases: ['Latium', 'Regione Lazio', 'Rome Region', 'Lacio'],
    description: 'Central Italian region situated on the Tyrrhenian Sea, home to Italy’s historic capital city Rome.',
    source: NATURAL_EARTH_PROVENANCE,
  },
  // 5. Île-de-France, France [FR-IDF] (Contains Paris)
  {
    id: 'region_fr_idf',
    name: 'Île-de-France',
    namePt: 'Ilha de França',
    code: 'FR-IDF',
    countryId: 'france',
    countryCode: 'FR',
    countryName: 'France',
    type: 'region',
    capital: 'Paris',
    population: 12278210,
    areaKm2: 12012,
    bounds: {
      west: 1.45,
      south: 48.12,
      east: 3.56,
      north: 49.24,
    },
    centroid: { latitude: 48.8566, longitude: 2.3522 }, // Paris centroid
    aliases: ['Paris Region', 'Region Parisienne', 'Ile de France', 'IDF'],
    description: 'Most populous region of France containing the metropolis of Paris along the Seine River.',
    source: NATURAL_EARTH_PROVENANCE,
  },
  // 6. Tokyo Metropolis, Japan [JP-13]
  {
    id: 'region_jp_13',
    name: 'Tokyo',
    namePt: 'Tóquio',
    code: 'JP-13',
    countryId: 'japan',
    countryCode: 'JP',
    countryName: 'Japan',
    type: 'prefecture',
    capital: 'Shinjuku',
    population: 14040000,
    areaKm2: 2194,
    bounds: {
      west: 138.98,
      south: 35.52,
      east: 139.92,
      north: 35.89,
    },
    centroid: { latitude: 35.6762, longitude: 139.6503 },
    aliases: ['Tokyo Metropolis', 'Tokyo Prefecture', 'Tokyo-to', 'Tóquio Metrópole'],
    description: 'Capital metropolis prefecture of Japan and the core of the Greater Tokyo metropolitan area.',
    source: NATURAL_EARTH_PROVENANCE,
  },
  // 7. Seoul Capital Area, South Korea [KR-11]
  {
    id: 'region_kr_11',
    name: 'Seoul',
    namePt: 'Seul',
    code: 'KR-11',
    countryId: 'south_korea',
    countryCode: 'KR',
    countryName: 'South Korea',
    type: 'capital_district',
    capital: 'Seoul',
    population: 9450000,
    areaKm2: 605,
    bounds: {
      west: 126.76,
      south: 37.43,
      east: 127.18,
      north: 37.70,
    },
    centroid: { latitude: 37.5665, longitude: 126.978 },
    aliases: ['Seoul Special City', 'Seoul-teukbyeolsi', 'Seul'],
    description: 'Special City and capital of South Korea situated along the Han River basin.',
    source: NATURAL_EARTH_PROVENANCE,
  },
  // 8. Buenos Aires Province & CABA, Argentina [AR-B]
  {
    id: 'region_ar_b',
    name: 'Buenos Aires',
    namePt: 'Buenos Aires',
    code: 'AR-B',
    countryId: 'argentina',
    countryCode: 'AR',
    countryName: 'Argentina',
    type: 'province',
    capital: 'La Plata',
    population: 17569053,
    areaKm2: 307571,
    bounds: {
      west: -63.38,
      south: -41.04,
      east: -56.66,
      north: -33.29,
    },
    centroid: { latitude: -34.6037, longitude: -58.3816 },
    aliases: ['Provincia de Buenos Aires', 'Buenos Aires Province', 'PBA'],
    description: 'Largest and most populous Argentine province surrounding the Autonomous City of Buenos Aires on the Río de la Plata.',
    source: NATURAL_EARTH_PROVENANCE,
  },
  // 9. New York State, United States [US-NY]
  {
    id: 'region_us_ny',
    name: 'New York',
    namePt: 'Nova York',
    code: 'US-NY',
    countryId: 'united_states',
    countryCode: 'US',
    countryName: 'United States',
    type: 'state',
    capital: 'Albany',
    population: 19571216,
    areaKm2: 141297,
    bounds: {
      west: -79.76,
      south: 40.49,
      east: -71.85,
      north: 45.01,
    },
    centroid: { latitude: 40.7128, longitude: -74.006 }, // New York City centroid
    aliases: ['New York State', 'NYS', 'State of New York', 'NY', 'Nova Iorque'],
    description: 'Northeastern U.S. state encompassing New York City, Long Island, and the Adirondack mountains.',
    source: NATURAL_EARTH_PROVENANCE,
  },
  // 10. California, United States [US-CA]
  {
    id: 'region_us_ca',
    name: 'California',
    namePt: 'Califórnia',
    code: 'US-CA',
    countryId: 'united_states',
    countryCode: 'US',
    countryName: 'United States',
    type: 'state',
    capital: 'Sacramento',
    population: 39029342,
    areaKm2: 423970,
    bounds: {
      west: -124.48,
      south: 32.53,
      east: -114.13,
      north: 42.01,
    },
    centroid: { latitude: 36.7783, longitude: -119.4179 },
    aliases: ['State of California', 'CA', 'Golden State', 'Califórnia'],
    description: 'Western U.S. state stretching along the Pacific coastline with diverse geography and major tech economies.',
    source: NATURAL_EARTH_PROVENANCE,
  },
  // 11. Greater London / England, United Kingdom [GB-ENG]
  {
    id: 'region_gb_eng',
    name: 'England',
    namePt: 'Inglaterra',
    code: 'GB-ENG',
    countryId: 'united_kingdom',
    countryCode: 'GB',
    countryName: 'United Kingdom',
    type: 'constituent_country',
    capital: 'London',
    population: 56489800,
    areaKm2: 130279,
    bounds: {
      west: -5.72,
      south: 49.95,
      east: 1.76,
      north: 55.81,
    },
    centroid: { latitude: 51.5074, longitude: -0.1278 }, // London centroid
    aliases: ['Greater London', 'London Region', 'Inglaterra', 'UK England'],
    description: 'Most populous country within the United Kingdom containing London, Oxford, and Cambridge.',
    source: NATURAL_EARTH_PROVENANCE,
  },
  // 12. Lisbon District, Portugal [PT-11]
  {
    id: 'region_pt_11',
    name: 'Lisbon',
    namePt: 'Lisboa',
    code: 'PT-11',
    countryId: 'portugal',
    countryCode: 'PT',
    countryName: 'Portugal',
    type: 'department',
    capital: 'Lisbon',
    population: 2275591,
    areaKm2: 2761,
    bounds: {
      west: -9.50,
      south: 38.68,
      east: -8.78,
      north: 39.31,
    },
    centroid: { latitude: 38.7223, longitude: -9.1393 },
    aliases: ['Distrito de Lisboa', 'Lisbon District', 'Lisboa Região'],
    description: 'Western Portuguese district on the Atlantic coast encompassing capital Lisbon and the Sintra mountains.',
    source: NATURAL_EARTH_PROVENANCE,
  },
  // 13. Berlin, Germany [DE-BE]
  {
    id: 'region_de_be',
    name: 'Berlin',
    namePt: 'Berlim',
    code: 'DE-BE',
    countryId: 'germany',
    countryCode: 'DE',
    countryName: 'Germany',
    type: 'state',
    capital: 'Berlin',
    population: 3755251,
    areaKm2: 891.8,
    bounds: {
      west: 13.08,
      south: 52.33,
      east: 13.76,
      north: 52.68,
    },
    centroid: { latitude: 52.52, longitude: 13.405 },
    aliases: ['Land Berlin', 'Federal State of Berlin', 'Berlim'],
    description: 'Federal capital city-state of Germany located in northeastern Germany along the Spree river.',
    source: NATURAL_EARTH_PROVENANCE,
  },
  // 14. Bavaria, Germany [DE-BY]
  {
    id: 'region_de_by',
    name: 'Bavaria',
    namePt: 'Baviera',
    code: 'DE-BY',
    countryId: 'germany',
    countryCode: 'DE',
    countryName: 'Germany',
    type: 'state',
    capital: 'Munich',
    population: 13140183,
    areaKm2: 70550,
    bounds: {
      west: 8.97,
      south: 47.27,
      east: 13.84,
      north: 50.56,
    },
    centroid: { latitude: 48.7904, longitude: 11.4979 },
    aliases: ['Freistaat Bayern', 'Bayern', 'Baviera'],
    description: 'Southeastern federal state of Germany featuring the Bavarian Alps, Munich, and the Danube basin.',
    source: NATURAL_EARTH_PROVENANCE,
  },
  // 15. Cairo Governorate, Egypt [EG-C]
  {
    id: 'region_eg_c',
    name: 'Cairo Governorate',
    namePt: 'Província do Cairo',
    code: 'EG-C',
    countryId: 'egypt',
    countryCode: 'EG',
    countryName: 'Egypt',
    type: 'governorate',
    capital: 'Cairo',
    population: 10200000,
    areaKm2: 3085,
    bounds: {
      west: 31.13,
      south: 29.80,
      east: 31.85,
      north: 30.25,
    },
    centroid: { latitude: 30.0444, longitude: 31.2357 },
    aliases: ['Muhafazat al-Qahirah', 'Cairo Region', 'O Cairo'],
    description: 'Administrative governorate centered on Egypt’s national capital along the historic Nile Delta.',
    source: NATURAL_EARTH_PROVENANCE,
  },
  // 16. New South Wales, Australia [AU-NSW] (Contains Sydney)
  {
    id: 'region_au_nsw',
    name: 'New South Wales',
    namePt: 'Nova Gales do Sul',
    code: 'AU-NSW',
    countryId: 'australia',
    countryCode: 'AU',
    countryName: 'Australia',
    type: 'state',
    capital: 'Sydney',
    population: 8180000,
    areaKm2: 801150,
    bounds: {
      west: 141.00,
      south: -37.50,
      east: 153.64,
      north: -28.16,
    },
    centroid: { latitude: -33.8688, longitude: 151.2093 }, // Sydney centroid
    aliases: ['NSW', 'State of New South Wales', 'Nova Gales do Sul'],
    description: 'Southeastern Australian state encompassing Sydney Harbour, Blue Mountains, and agricultural hinterland.',
    source: NATURAL_EARTH_PROVENANCE,
  },
  // 17. Mexico City, Mexico [MX-CMX]
  {
    id: 'region_mx_cmx',
    name: 'Mexico City',
    namePt: 'Cidade do México',
    code: 'MX-CMX',
    countryId: 'mexico',
    countryCode: 'MX',
    countryName: 'Mexico',
    type: 'capital_district',
    capital: 'Mexico City',
    population: 9209944,
    areaKm2: 1485,
    bounds: {
      west: -99.36,
      south: 19.05,
      east: -98.94,
      north: 19.59,
    },
    centroid: { latitude: 19.4326, longitude: -99.1332 },
    aliases: ['CDMX', 'Ciudad de México', 'Distrito Federal', 'DF'],
    description: 'Federal capital entity of Mexico situated in the high Valley of Mexico plateau.',
    source: NATURAL_EARTH_PROVENANCE,
  },
  // 18. Western Cape, South Africa [ZA-WC] (Contains Cape Town)
  {
    id: 'region_za_wc',
    name: 'Western Cape',
    namePt: 'Cabo Ocidental',
    code: 'ZA-WC',
    countryId: 'south_africa',
    countryCode: 'ZA',
    countryName: 'South Africa',
    type: 'province',
    capital: 'Cape Town',
    population: 7113776,
    areaKm2: 129462,
    bounds: {
      west: 17.76,
      south: -34.83,
      east: 24.23,
      north: -30.43,
    },
    centroid: { latitude: -33.9249, longitude: 18.4241 }, // Cape Town centroid
    aliases: ['Wes-Kaap', 'Provinsie Wes-Kaap', 'Cape Town Province', 'Cabo Ocidental'],
    description: 'South African province framing the Atlantic and Indian Oceans, Table Mountain, and the Cape Peninsula.',
    source: NATURAL_EARTH_PROVENANCE,
  },
];

export function getAdministrativeRegionByCode(code: string): AdministrativeRegion | undefined {
  const norm = code.trim().toUpperCase();
  return GLOBAL_ADMINISTRATIVE_REGIONS.find((r) => r.code.toUpperCase() === norm || r.id === code.toLowerCase());
}

export function searchAdministrativeRegions(query: string): AdministrativeRegion[] {
  if (!query || query.trim().length < 2) return [];
  const token = query.trim().toLowerCase();

  return GLOBAL_ADMINISTRATIVE_REGIONS.filter((r) => {
    if (r.code.toLowerCase() === token) return true;
    if (r.name.toLowerCase().includes(token)) return true;
    if (r.namePt && r.namePt.toLowerCase().includes(token)) return true;
    if (r.capital.toLowerCase().includes(token)) return true;
    return r.aliases.some((a) => a.toLowerCase().includes(token));
  });
}
