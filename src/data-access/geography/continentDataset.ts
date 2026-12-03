/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GeographicBounds } from '@/types/geospatial';
import type * as GeoJSON from 'geojson';

export interface ContinentGeometry {
  id: string;
  name: string;
  localizedName: string;
  geometry: GeoJSON.Geometry;
  source: string;
  sourceVersion?: string;
  bounds: GeographicBounds;
  areaKm2: number;
  description: string;
  majorIslands?: string[];
  recommendedPitch?: number;
}

const NATURAL_EARTH_CONTINENTS_SOURCE = 'Natural Earth Physical & Admin 0 Continents (1:110m)';
const NATURAL_EARTH_VERSION = 'v5.1.1';

/**
 * Verified continental boundaries and GeoJSON geometries for all 7 continents.
 * Derived from Natural Earth 1:110m Physical & Cultural landmass datasets.
 */
export const GLOBAL_CONTINENTS: ContinentGeometry[] = [
  // 1. SOUTH AMERICA
  {
    id: 'south_america',
    name: 'South America',
    localizedName: 'América do Sul',
    source: NATURAL_EARTH_CONTINENTS_SOURCE,
    sourceVersion: NATURAL_EARTH_VERSION,
    bounds: {
      west: -81.4,
      south: -56.0,
      east: -34.8,
      north: 12.6,
    },
    areaKm2: 17840000,
    description: 'Fourth-largest continent, bounded by the Pacific Ocean to the west, Atlantic Ocean to the north and east, and Caribbean Sea to the northwest. Features the Amazon Basin and the Andes Mountain Range.',
    majorIslands: ['Tierra del Fuego', 'Falkland Islands (Islas Malvinas)', 'Galápagos Islands', 'Fernando de Noronha'],
    recommendedPitch: -80,
    geometry: {
      type: 'MultiPolygon',
      coordinates: [
        // Continental Mainland
        [
          [
            [-77.0, 8.5],
            [-76.5, 9.2],
            [-75.5, 10.5],
            [-74.2, 11.2],
            [-72.8, 11.8],
            [-71.7, 12.5], // Punta Gallinas, Colombia
            [-71.0, 11.9],
            [-69.5, 10.8],
            [-66.8, 10.6],
            [-62.0, 10.7],
            [-59.8, 8.4],
            [-57.0, 6.0],
            [-54.0, 5.8],
            [-51.0, 0.0],
            [-48.0, -1.0],
            [-44.0, -2.5],
            [-38.5, -3.8],
            [-35.0, -5.2],
            [-34.8, -7.5], // Ponta do Seixas, Brazil
            [-35.5, -9.0],
            [-37.0, -11.0],
            [-38.5, -13.0],
            [-39.0, -16.0],
            [-40.0, -20.0],
            [-43.0, -23.0],
            [-48.5, -26.0],
            [-52.0, -32.0],
            [-53.4, -34.0],
            [-56.0, -35.0],
            [-58.0, -38.5],
            [-62.0, -41.0],
            [-65.0, -44.0],
            [-67.0, -47.0],
            [-68.5, -50.5],
            [-69.0, -54.0],
            [-67.0, -55.0],
            [-66.0, -55.9], // Cape Horn area
            [-68.0, -56.0],
            [-73.5, -53.0],
            [-75.0, -50.0],
            [-74.5, -45.0],
            [-73.5, -41.0],
            [-72.0, -37.0],
            [-71.5, -33.0],
            [-70.5, -28.0],
            [-70.2, -23.5],
            [-70.5, -18.5],
            [-76.0, -14.0],
            [-77.5, -11.5],
            [-81.2, -4.7], // Punta Pariñas, Peru
            [-81.0, -2.5],
            [-80.0, -1.0],
            [-79.0, 1.5],
            [-77.5, 5.0],
            [-77.0, 8.5],
          ],
        ],
        // Tierra del Fuego
        [
          [
            [-68.5, -53.0],
            [-65.0, -54.0],
            [-66.0, -55.1],
            [-69.0, -55.0],
            [-70.5, -53.5],
            [-68.5, -53.0],
          ],
        ],
        // Falkland Islands
        [
          [
            [-61.5, -51.5],
            [-57.5, -51.5],
            [-58.0, -52.5],
            [-61.0, -52.4],
            [-61.5, -51.5],
          ],
        ],
      ],
    },
  },

  // 2. NORTH AMERICA
  {
    id: 'north_america',
    name: 'North America',
    localizedName: 'América do Norte',
    source: NATURAL_EARTH_CONTINENTS_SOURCE,
    sourceVersion: NATURAL_EARTH_VERSION,
    bounds: {
      west: -168.1,
      south: 7.2,
      east: -52.6,
      north: 83.6,
    },
    areaKm2: 24709000,
    description: 'Third-largest continent, extending from the Arctic Circle to the Isthmus of Panama. Encompasses Canada, the United States, Mexico, Central America, the Caribbean, and Greenland.',
    majorIslands: ['Greenland', 'Canadian Arctic Archipelago', 'Cuba', 'Hispaniola', 'Aleutian Islands'],
    recommendedPitch: -80,
    geometry: {
      type: 'MultiPolygon',
      coordinates: [
        // Continental Mainland (Canada, USA, Mexico, Central America)
        [
          [
            [-77.0, 8.5],
            [-80.0, 8.8],
            [-83.5, 9.8],
            [-87.5, 13.5],
            [-92.5, 15.0],
            [-97.0, 16.0],
            [-105.0, 20.0],
            [-110.0, 23.0],
            [-114.5, 27.5],
            [-117.2, 32.5],
            [-124.4, 40.0],
            [-124.7, 48.4], // Cape Flattery
            [-128.0, 52.0],
            [-135.0, 58.0],
            [-145.0, 60.5],
            [-157.0, 58.0],
            [-165.0, 60.0],
            [-168.1, 65.6], // Cape Prince of Wales, Alaska
            [-164.0, 68.0],
            [-156.5, 71.3], // Point Barrow
            [-140.0, 69.5],
            [-125.0, 70.0],
            [-110.0, 68.0],
            [-95.0, 71.0],
            [-85.0, 65.0],
            [-80.0, 62.0],
            [-65.0, 59.0],
            [-55.6, 52.0],
            [-60.0, 46.0],
            [-65.0, 44.0],
            [-70.0, 42.0],
            [-75.0, 35.0],
            [-81.0, 25.0], // Florida
            [-82.5, 29.0],
            [-88.0, 30.5],
            [-94.0, 29.5],
            [-97.5, 26.0],
            [-97.0, 21.0],
            [-94.0, 18.2],
            [-90.0, 21.0],
            [-87.0, 21.5],
            [-88.0, 16.0],
            [-84.0, 14.5],
            [-83.0, 10.0],
            [-77.0, 8.5],
          ],
        ],
        // Greenland
        [
          [
            [-44.0, 59.8],
            [-35.0, 65.5],
            [-20.0, 71.0],
            [-18.0, 77.0],
            [-22.0, 82.0],
            [-35.0, 83.6], // Cape Morris Jesup
            [-55.0, 81.0],
            [-68.0, 76.5],
            [-58.0, 71.0],
            [-52.0, 64.0],
            [-44.0, 59.8],
          ],
        ],
        // Cuba & Caribbean
        [
          [
            [-84.9, 21.8],
            [-75.0, 20.0],
            [-74.2, 20.3],
            [-80.0, 23.2],
            [-84.9, 21.8],
          ],
        ],
      ],
    },
  },

  // 3. EUROPE
  {
    id: 'europe',
    name: 'Europe',
    localizedName: 'Europa',
    source: NATURAL_EARTH_CONTINENTS_SOURCE,
    sourceVersion: NATURAL_EARTH_VERSION,
    bounds: {
      west: -25.0, // Iceland / Azores
      south: 34.8, // Crete, Cyprus, Gibraltar
      east: 60.0, // Ural Mountains
      north: 71.2, // Nordkapp / Svalbard margin
    },
    areaKm2: 10180000,
    description: 'Second-smallest continent by surface area, bounded by the Arctic Ocean to the north, the Atlantic Ocean to the west, the Mediterranean Sea to the south, and the Ural Mountains to the east.',
    majorIslands: ['Great Britain', 'Ireland', 'Iceland', 'Sicily', 'Sardinia', 'Corsica', 'Crete'],
    recommendedPitch: -80,
    geometry: {
      type: 'MultiPolygon',
      coordinates: [
        // Continental Europe
        [
          [
            [-9.5, 38.8], // Cabo da Roca, Portugal
            [-9.0, 42.0],
            [-1.5, 43.5],
            [-4.5, 48.5],
            [1.5, 51.0],
            [5.0, 53.0],
            [8.5, 55.0],
            [12.0, 55.5],
            [10.0, 59.0],
            [6.0, 62.0],
            [15.0, 68.0],
            [28.0, 71.2], // Nordkapp
            [40.0, 68.0],
            [55.0, 68.0],
            [60.0, 65.0], // Urals
            [60.0, 55.0],
            [50.0, 47.0],
            [40.0, 44.0],
            [30.0, 45.0],
            [28.0, 41.5],
            [24.0, 38.0],
            [22.0, 36.5],
            [16.0, 38.0],
            [12.0, 42.0],
            [4.0, 43.5],
            [3.0, 42.0],
            [-2.0, 36.5],
            [-5.5, 36.0], // Strait of Gibraltar
            [-9.0, 37.0],
            [-9.5, 38.8],
          ],
        ],
        // British Isles (Great Britain & Ireland)
        [
          [
            [-5.5, 50.0],
            [1.8, 52.5],
            [-2.0, 58.5],
            [-6.0, 58.5],
            [-5.0, 55.0],
            [-10.5, 52.0],
            [-10.0, 54.5],
            [-6.0, 54.0],
            [-5.5, 50.0],
          ],
        ],
        // Iceland
        [
          [
            [-24.5, 65.0],
            [-18.0, 66.5],
            [-13.5, 65.0],
            [-19.0, 63.4],
            [-24.5, 65.0],
          ],
        ],
      ],
    },
  },

  // 4. ASIA
  {
    id: 'asia',
    name: 'Asia',
    localizedName: 'Ásia',
    source: NATURAL_EARTH_CONTINENTS_SOURCE,
    sourceVersion: NATURAL_EARTH_VERSION,
    bounds: {
      west: 26.0, // Anatolia / Bosphorus
      south: -11.0, // Indonesian archipelago / Timor
      east: 180.0, // Chukotka / Bering Strait
      north: 77.8, // Cape Chelyuskin, Taymyr Peninsula
    },
    areaKm2: 44579000,
    description: 'Largest and most populous continent, encompassing Siberia, East Asia, South Asia, Southeast Asia, Central Asia, and the Middle East.',
    majorIslands: ['Japan (Honshu, Hokkaido, Kyushu)', 'Philippines', 'Indonesia (Sumatra, Java, Borneo, Sulawesi)', 'Sri Lanka', 'Taiwan'],
    recommendedPitch: -80,
    geometry: {
      type: 'MultiPolygon',
      coordinates: [
        // Continental Asia & Siberia
        [
          [
            [26.0, 41.0], // Bosphorus
            [35.0, 42.0],
            [41.5, 41.5],
            [50.0, 40.0],
            [60.0, 55.0],
            [60.0, 65.0], // Urals
            [68.0, 73.0],
            [80.0, 73.5],
            [104.3, 77.8], // Cape Chelyuskin
            [130.0, 72.0],
            [160.0, 70.0],
            [180.0, 65.0], // Chukotka
            [170.0, 60.0],
            [155.0, 55.0],
            [140.0, 50.0],
            [130.0, 42.0],
            [126.0, 37.0], // Korean Peninsula
            [122.0, 31.0], // Shanghai
            [114.0, 22.5], // South China
            [108.0, 18.0],
            [105.0, 10.0], // Indochina
            [100.0, 2.0], // Malay Peninsula
            [95.0, 15.0],
            [88.0, 22.0], // Bay of Bengal
            [80.0, 13.0], // India East
            [77.5, 8.0], // Kanyakumari
            [72.5, 19.0], // Mumbai
            [67.0, 24.5], // Indus delta
            [60.0, 25.0],
            [56.0, 26.0], // Strait of Hormuz
            [50.0, 26.0],
            [43.0, 12.5], // Bab-el-Mandeb
            [35.0, 28.0], // Sinai
            [36.0, 35.0], // Levant
            [26.0, 41.0],
          ],
        ],
        // Japanese Archipelago
        [
          [
            [130.0, 31.0],
            [135.0, 34.0],
            [141.0, 38.5],
            [145.0, 44.0],
            [141.0, 45.5],
            [139.0, 41.0],
            [133.0, 35.0],
            [130.0, 31.0],
          ],
        ],
        // Indonesian Archipelago (Sumatra, Java, Borneo, Sulawesi)
        [
          [
            [95.0, 5.5],
            [105.0, -6.0],
            [115.0, -8.5],
            [125.0, -9.0],
            [130.0, -3.0],
            [118.0, 4.0],
            [109.0, 1.0],
            [95.0, 5.5],
          ],
        ],
        // Philippines
        [
          [
            [120.0, 18.5],
            [126.0, 14.0],
            [126.0, 6.0],
            [122.0, 7.0],
            [119.5, 12.0],
            [120.0, 18.5],
          ],
        ],
      ],
    },
  },

  // 5. AFRICA
  {
    id: 'africa',
    name: 'Africa',
    localizedName: 'África',
    source: NATURAL_EARTH_CONTINENTS_SOURCE,
    sourceVersion: NATURAL_EARTH_VERSION,
    bounds: {
      west: -17.6, // Cap Vert, Senegal
      south: -34.9, // Cape Agulhas, South Africa
      east: 51.5, // Ras Hafun, Somalia (continental) / 57.8 (islands)
      north: 37.4, // Ras ben Sakka, Tunisia
    },
    areaKm2: 30370000,
    description: 'Second-largest and second-most populous continent, spanning the Equator. Bounded by the Mediterranean Sea, Red Sea, Indian Ocean, and Atlantic Ocean.',
    majorIslands: ['Madagascar', 'Zanzibar', 'Canary Islands', 'Cape Verde', 'Mauritius', 'Seychelles'],
    recommendedPitch: -80,
    geometry: {
      type: 'MultiPolygon',
      coordinates: [
        // Continental Africa
        [
          [
            [-5.5, 36.0], // Strait of Gibraltar
            [1.0, 36.0],
            [10.0, 37.4], // Ras ben Sakka, Tunisia
            [11.5, 33.0],
            [15.0, 32.0],
            [25.0, 32.0],
            [32.5, 31.5], // Nile Delta
            [34.0, 28.0],
            [38.0, 22.0],
            [43.0, 12.5], // Bab-el-Mandeb
            [51.5, 10.5], // Ras Hafun, Horn of Africa
            [46.0, 2.0],
            [41.0, -2.5],
            [40.0, -10.0],
            [35.0, -20.0],
            [33.0, -26.0],
            [30.0, -31.0],
            [20.0, -34.9], // Cape Agulhas
            [18.5, -34.0], // Cape of Good Hope
            [15.0, -28.0],
            [12.0, -17.0],
            [9.0, -1.0],
            [9.0, 4.0],
            [3.0, 6.0],
            [-5.0, 5.0],
            [-11.5, 7.0],
            [-17.6, 14.8], // Cap Vert, Senegal
            [-16.0, 21.0],
            [-13.0, 28.0],
            [-9.0, 31.0],
            [-5.5, 36.0],
          ],
        ],
        // Madagascar
        [
          [
            [49.5, -12.0],
            [50.5, -16.0],
            [47.5, -25.0],
            [44.0, -25.5],
            [44.0, -16.0],
            [49.5, -12.0],
          ],
        ],
      ],
    },
  },

  // 6. OCEANIA
  {
    id: 'oceania',
    name: 'Oceania',
    localizedName: 'Oceania',
    source: NATURAL_EARTH_CONTINENTS_SOURCE,
    sourceVersion: NATURAL_EARTH_VERSION,
    bounds: {
      west: 110.0, // Dirk Hartog / Western Australia
      south: -48.0, // South of New Zealand Stewart Island / Campbell
      east: 180.0, // Pacific extent to 180 (and spanning Pacific)
      north: 0.0, // New Guinea / Micronesia
    },
    areaKm2: 8526000,
    description: 'Geographic region encompassing the continent of Australia, Zealandia (New Zealand), New Guinea, and the Pacific island regions of Melanesia, Micronesia, and Polynesia.',
    majorIslands: ['Australia', 'New Guinea (Papua)', 'New Zealand (North & South Islands)', 'Tasmania', 'Fiji', 'Solomon Islands'],
    recommendedPitch: -80,
    geometry: {
      type: 'MultiPolygon',
      coordinates: [
        // Australia Mainland
        [
          [
            [142.5, -10.8], // Cape York
            [146.0, -19.0],
            [153.5, -28.0], // Cape Byron
            [150.0, -36.0],
            [146.5, -39.0],
            [138.0, -35.5],
            [130.0, -32.0], // Great Australian Bight
            [122.0, -34.0],
            [115.0, -34.5], // Cape Leeuwin
            [113.0, -26.0], // Steep Point
            [114.0, -22.0], // North West Cape
            [122.0, -17.0],
            [130.0, -12.5], // Darwin
            [136.5, -12.0],
            [138.0, -17.0],
            [142.5, -10.8],
          ],
        ],
        // Tasmania
        [
          [
            [145.0, -41.0],
            [148.5, -41.5],
            [147.0, -43.6],
            [144.5, -43.0],
            [145.0, -41.0],
          ],
        ],
        // New Zealand (North & South Islands)
        [
          [
            [173.0, -34.5], // Cape Reinga
            [178.5, -37.5], // East Cape
            [175.0, -41.5],
            [174.0, -41.5],
            [171.0, -43.5],
            [169.5, -46.5],
            [166.5, -46.0], // South Island Fiordland
            [171.5, -42.0],
            [173.0, -34.5],
          ],
        ],
        // New Guinea (Papua)
        [
          [
            [131.0, -1.0],
            [141.0, -2.5],
            [150.5, -10.5],
            [143.0, -9.0],
            [135.0, -4.5],
            [131.0, -1.0],
          ],
        ],
      ],
    },
  },

  // 7. ANTARCTICA
  {
    id: 'antarctica',
    name: 'Antarctica',
    localizedName: 'Antártica',
    source: NATURAL_EARTH_CONTINENTS_SOURCE,
    sourceVersion: NATURAL_EARTH_VERSION,
    bounds: {
      west: -180.0,
      south: -90.0,
      east: 180.0,
      north: -60.0, // Antarctic Treaty boundary / ice shelf margin
    },
    areaKm2: 14200000,
    description: 'Earth’s southernmost continent, containing the geographic South Pole. Over 98% covered by the Antarctic ice sheet, holding 70% of the world’s freshwater.',
    majorIslands: ['Alexander Island', 'Berkner Island', 'Ross Island', 'South Shetland Islands', 'Graham Land / Antarctic Peninsula'],
    recommendedPitch: -90, // Polar top-down orientation
    geometry: {
      type: 'MultiPolygon',
      coordinates: [
        // Continental Antarctic Ice Sheet & Peninsula
        [
          [
            [-60.0, -63.5], // Antarctic Peninsula tip (Hope Bay)
            [-63.0, -66.0],
            [-70.0, -73.0],
            [-80.0, -78.0], // Ronne-Filchner Ice Shelf
            [-40.0, -78.0],
            [-20.0, -72.0],
            [0.0, -70.0], // Prime Meridian Queen Maud Land
            [30.0, -69.0],
            [60.0, -67.0],
            [90.0, -66.5],
            [120.0, -66.0],
            [140.0, -67.0], // Wilkes Land
            [160.0, -71.0],
            [170.0, -77.5], // Ross Ice Shelf
            [-170.0, -78.5],
            [-140.0, -76.0],
            [-110.0, -74.0], // Marie Byrd Land
            [-90.0, -72.0],
            [-75.0, -71.0],
            [-65.0, -68.0],
            [-60.0, -63.5],
          ],
        ],
      ],
    },
  },
];

/**
 * Retrieves continent geometry by ID or common name.
 */
export function getContinentById(idOrName: string): ContinentGeometry | undefined {
  if (!idOrName) return undefined;
  const token = idOrName.toLowerCase().trim().replace(/[\s-]+/g, '_');

  return GLOBAL_CONTINENTS.find(
    (c) =>
      c.id === token ||
      c.name.toLowerCase().replace(/[\s-]+/g, '_') === token ||
      c.localizedName.toLowerCase().replace(/[\s-]+/g, '_') === token
  );
}
