import { CountryRecord } from '@/types/geospatial';
import { getCountryGeoJsonGeometry } from './countryGeometries';

const NATURAL_EARTH_PROVENANCE = {
  provider: 'Natural Earth Admin 0 — Countries (Cultural Vectors)',
  sourceUrl: 'https://www.naturalearthdata.com/',
  retrievedAt: new Date().toISOString(),
  license: 'Public Domain',
  attribution: 'Natural Earth / UN Statistics Division / ISO 3166-1',
};

const RAW_GLOBAL_COUNTRIES: CountryRecord[] = [
  // 1. BRAZIL
  {
    id: 'brazil',
    name: 'Brazil',
    namePt: 'Brasil',
    officialName: 'Federative Republic of Brazil',
    iso2: 'BR',
    iso3: 'BRA',
    aliases: [
      'brasil',
      'brazil',
      'br',
      'bra',
      'republica federativa do brasil',
      'federative republic of brazil',
      'pindorama',
    ],
    capital: 'Brasília',
    capitalCoordinates: { latitude: -15.7975, longitude: -47.8919 },
    continent: 'South America',
    population: 215313498,
    areaKm2: 8515767,
    bounds: {
      west: -73.99, // Serra do Divisor, Acre
      south: -33.75, // Arroio Chuí, Rio Grande do Sul
      east: -34.79, // Ponta do Seixas, Paraíba (or -28.84 with oceanic islands)
      north: 5.27, // Monte Caburaí, Roraima
    },
    centroid: { latitude: -14.235, longitude: -51.9253 },
    description: 'Largest country in South America and the fifth-largest nation in the world by both area and population. Home to the majority of the Amazon basin.',
    descriptionPt: 'Maior país da América do Sul e o quinto maior do mundo em área territorial e população. Abriga a maior parte da Bacia Amazônica.',
    source: NATURAL_EARTH_PROVENANCE,
  },

  // 2. ARGENTINA
  {
    id: 'argentina',
    name: 'Argentina',
    namePt: 'Argentina',
    officialName: 'Argentine Republic',
    iso2: 'AR',
    iso3: 'ARG',
    aliases: [
      'argentina',
      'ar',
      'arg',
      'republica argentina',
      'argentine republic',
    ],
    capital: 'Buenos Aires',
    capitalCoordinates: { latitude: -34.6037, longitude: -58.3816 },
    continent: 'South America',
    population: 46044703,
    areaKm2: 2780400,
    bounds: {
      west: -73.57, // Andes / Los Glaciares
      south: -55.06, // Tierra del Fuego / Beagle Channel
      east: -53.64, // Bernardo de Irigoyen, Misiones
      north: -21.78, // Jujuy / Río Grande de San Juan
    },
    centroid: { latitude: -38.4161, longitude: -63.6167 },
    description: 'Second-largest country in South America, stretching from tropical northern valleys down to the subantarctic tip of Tierra del Fuego.',
    descriptionPt: 'Segundo maior país da América do Sul, estendendo-se das florestas subtropicais ao norte até o extremo austral da Terra do Fogo.',
    source: NATURAL_EARTH_PROVENANCE,
  },

  // 3. JAPAN
  {
    id: 'japan',
    name: 'Japan',
    namePt: 'Japão',
    officialName: 'Japan',
    iso2: 'JP',
    iso3: 'JPN',
    aliases: [
      'japao',
      'japão',
      'japan',
      'jp',
      'jpn',
      'nippon',
      'nihon',
      'terra do sol nascente',
    ],
    capital: 'Tokyo',
    capitalCoordinates: { latitude: 35.6762, longitude: 139.6503 },
    continent: 'Asia',
    population: 124500000,
    areaKm2: 377975,
    bounds: {
      west: 122.93, // Yonaguni Island
      south: 24.04, // Ryukyu / Yaeyama Islands
      east: 146.00, // Cape Nosappu, Hokkaido
      north: 45.52, // Cape Soya, Hokkaido
    },
    centroid: { latitude: 36.2048, longitude: 138.2529 },
    description: 'Stratovolcanic archipelago of over 6,800 islands situated on the Pacific Ring of Fire, extending across Hokkaido, Honshu, Shikoku, and Kyushu.',
    descriptionPt: 'Arquipélago estratovulcânico de mais de 6.800 ilhas situado no Círculo de Fogo do Pacífico, abrangendo Hokkaido, Honshu, Shikoku e Kyushu.',
    source: NATURAL_EARTH_PROVENANCE,
  },

  // 4. SOUTH KOREA
  {
    id: 'south_korea',
    name: 'South Korea',
    namePt: 'Coreia do Sul',
    officialName: 'Republic of Korea',
    iso2: 'KR',
    iso3: 'KOR',
    aliases: [
      'coreia do sul',
      'coreia',
      'south korea',
      'republic of korea',
      'korea',
      'kr',
      'kor',
      'rok',
      'coreia republica',
      'hanguk',
    ],
    capital: 'Seoul',
    capitalCoordinates: { latitude: 37.5665, longitude: 126.978 },
    continent: 'Asia',
    population: 51740000,
    areaKm2: 100210,
    bounds: {
      west: 124.61, // Baengnyeong Island
      south: 33.11, // Marado / Jeju Island
      east: 131.87, // Dokdo / Ulleungdo
      north: 38.61, // Goseong DMZ
    },
    centroid: { latitude: 35.9078, longitude: 127.7669 },
    description: 'Sovereign state in East Asia constituting the southern part of the Korean Peninsula, bounded by the Yellow Sea and Sea of Japan.',
    descriptionPt: 'Estado soberano no leste asiático constituindo a porção sul da Península Coreana, banhado pelo Mar Amarelo e pelo Mar do Japão.',
    source: NATURAL_EARTH_PROVENANCE,
  },

  // 5. NORTH KOREA
  {
    id: 'north_korea',
    name: 'North Korea',
    namePt: 'Coreia do Norte',
    officialName: "Democratic People's Republic of Korea",
    iso2: 'KP',
    iso3: 'PRK',
    aliases: [
      'coreia do norte',
      'coreia',
      'north korea',
      'democratic peoples republic of korea',
      'dprk',
      'korea',
      'kp',
      'prk',
      'choson',
    ],
    capital: 'Pyongyang',
    capitalCoordinates: { latitude: 39.0392, longitude: 125.7625 },
    continent: 'Asia',
    population: 26000000,
    areaKm2: 120538,
    bounds: {
      west: 124.18, // Sindo, North Pyongan
      south: 37.68, // Kaesong / DMZ
      east: 130.67, // Rason / Tumen River
      north: 43.01, // Onsong, North Hamgyong
    },
    centroid: { latitude: 40.3399, longitude: 127.5101 },
    description: 'Country in East Asia constituting the northern half of the Korean Peninsula, bordering China, Russia, and South Korea.',
    descriptionPt: 'País no leste asiático constituindo a metade norte da Península Coreana, fazendo fronteira com a China, Rússia e Coreia do Sul.',
    source: NATURAL_EARTH_PROVENANCE,
  },

  // 6. UNITED STATES
  {
    id: 'usa',
    name: 'United States',
    namePt: 'Estados Unidos',
    officialName: 'United States of America',
    iso2: 'US',
    iso3: 'USA',
    aliases: [
      'estados unidos',
      'estados unidos da america',
      'united states',
      'united states of america',
      'usa',
      'us',
      'eua',
      'america',
    ],
    capital: 'Washington, D.C.',
    capitalCoordinates: { latitude: 38.9072, longitude: -77.0369 },
    continent: 'North America',
    population: 334914895,
    areaKm2: 9833517,
    bounds: {
      west: -124.77, // Continental US west (Cape Alava, WA)
      south: 24.52, // Key West, FL
      east: -66.95, // West Quoddy Head, ME
      north: 49.38, // Northwest Angle, MN
    },
    centroid: { latitude: 37.0902, longitude: -95.7129 },
    description: 'Federal republic comprising 50 states, spanning diverse biomes from the Atlantic seaboard to the Pacific coast.',
    descriptionPt: 'República federal de 50 estados, com grande diversidade geográfica desde a costa atlântica até a costa do Pacífico.',
    source: NATURAL_EARTH_PROVENANCE,
  },

  // 7. CANADA
  {
    id: 'canada',
    name: 'Canada',
    namePt: 'Canadá',
    officialName: 'Canada',
    iso2: 'CA',
    iso3: 'CAN',
    aliases: ['canada', 'canadá', 'ca', 'can'],
    capital: 'Ottawa',
    capitalCoordinates: { latitude: 45.4215, longitude: -75.6972 },
    continent: 'North America',
    population: 40528396,
    areaKm2: 9984670,
    bounds: {
      west: -141.0, // Yukon border
      south: 41.68, // Pelee Island, Lake Erie
      east: -52.62, // Cape Spear, Newfoundland
      north: 83.11, // Cape Columbia, Ellesmere Island
    },
    centroid: { latitude: 56.1304, longitude: -106.3468 },
    description: 'Second-largest country in the world by total area, extending from the Atlantic to the Pacific and northward into the Arctic Ocean.',
    descriptionPt: 'Segundo maior país do mundo em área territorial, estendendo-se do Atlântico ao Pacífico e rumo ao norte até o Oceano Ártico.',
    source: NATURAL_EARTH_PROVENANCE,
  },

  // 8. PORTUGAL
  {
    id: 'portugal',
    name: 'Portugal',
    namePt: 'Portugal',
    officialName: 'Portuguese Republic',
    iso2: 'PT',
    iso3: 'PRT',
    aliases: ['portugal', 'pt', 'prt', 'republica portuguesa', 'lusitania'],
    capital: 'Lisbon',
    capitalCoordinates: { latitude: 38.7223, longitude: -9.1393 },
    continent: 'Europe',
    population: 10467366,
    areaKm2: 92212,
    bounds: {
      west: -9.53, // Cabo da Roca
      south: 36.96, // Cabo de Santa Maria, Faro
      east: -6.19, // Miranda do Douro
      north: 42.15, // Melgaço, Minho
    },
    centroid: { latitude: 39.3999, longitude: -8.2245 },
    description: 'Country situated on the western edge of the Iberian Peninsula, bounded by the Atlantic Ocean to the west and south and Spain to the north and east.',
    descriptionPt: 'País na orla ocidental da Península Ibérica, limitado pelo Oceano Atlântico a oeste e ao sul, e pela Espanha a norte e leste.',
    source: NATURAL_EARTH_PROVENANCE,
  },

  // 9. SPAIN
  {
    id: 'spain',
    name: 'Spain',
    namePt: 'Espanha',
    officialName: 'Kingdom of Spain',
    iso2: 'ES',
    iso3: 'ESP',
    aliases: ['espanha', 'spain', 'españa', 'es', 'esp', 'reino de españa'],
    capital: 'Madrid',
    capitalCoordinates: { latitude: 40.4168, longitude: -3.7038 },
    continent: 'Europe',
    population: 48592909,
    areaKm2: 505990,
    bounds: {
      west: -9.3, // Cabo Touriñán, Galicia
      south: 36.0, // Tarifa, Andalucia
      east: 3.32, // Cap de Creus, Catalonia
      north: 43.79, // Estaca de Bares
    },
    centroid: { latitude: 40.4637, longitude: -3.7492 },
    description: 'Country primarily occupying the Iberian Peninsula, with territory extending to the Balearic Islands and Canary Islands.',
    descriptionPt: 'País no sudoeste da Europa ocupando a maior parte da Península Ibérica, abrangendo também as Ilhas Baleares e Canárias.',
    source: NATURAL_EARTH_PROVENANCE,
  },

  // 10. FRANCE
  {
    id: 'france',
    name: 'France',
    namePt: 'França',
    officialName: 'French Republic',
    iso2: 'FR',
    iso3: 'FRA',
    aliases: ['franca', 'frança', 'france', 'fr', 'fra', 'republique francaise'],
    capital: 'Paris',
    capitalCoordinates: { latitude: 48.8566, longitude: 2.3522 },
    continent: 'Europe',
    population: 68373433,
    areaKm2: 643801,
    bounds: {
      west: -4.79, // Pointe de Corsen, Brittany
      south: 41.33, // Bonifacio, Corsica
      east: 9.56, // Corsica east
      north: 51.09, // Bray-Dunes, Nord
    },
    centroid: { latitude: 46.2276, longitude: 2.2137 },
    description: 'Western European nation spanning medieval cities, alpine peaks, Atlantic coasts and Mediterranean beaches.',
    descriptionPt: 'Nação da Europa Ocidental abrangendo relevos alpinos, costas atlânticas e praias mediterrâneas.',
    source: NATURAL_EARTH_PROVENANCE,
  },

  // 11. GERMANY
  {
    id: 'germany',
    name: 'Germany',
    namePt: 'Alemanha',
    officialName: 'Federal Republic of Germany',
    iso2: 'DE',
    iso3: 'DEU',
    aliases: [
      'alemanha',
      'germany',
      'deutschland',
      'de',
      'deu',
      'bundesrepublik deutschland',
    ],
    capital: 'Berlin',
    capitalCoordinates: { latitude: 52.52, longitude: 13.405 },
    continent: 'Europe',
    population: 84432670,
    areaKm2: 357022,
    bounds: {
      west: 5.87, // Isenbruch, North Rhine-Westphalia
      south: 47.27, // Haldenwanger Eck, Bavaria
      east: 15.04, // Neißeaue, Saxony
      north: 55.05, // List auf Sylt, Schleswig-Holstein
    },
    centroid: { latitude: 51.1657, longitude: 10.4515 },
    description: 'Central European federal republic with a landscape of forests, rivers, mountain ranges and North Sea beaches.',
    descriptionPt: 'República federal na Europa Central com paisagens de florestas, rios, cordilheiras e praias do Mar do Norte.',
    source: NATURAL_EARTH_PROVENANCE,
  },

  // 12. CHINA
  {
    id: 'china',
    name: 'China',
    namePt: 'China',
    officialName: "People's Republic of China",
    iso2: 'CN',
    iso3: 'CHN',
    aliases: [
      'china',
      'republica popular da china',
      'peoples republic of china',
      'cn',
      'chn',
      'zhongguo',
    ],
    capital: 'Beijing',
    capitalCoordinates: { latitude: 39.9042, longitude: 116.4074 },
    continent: 'Asia',
    population: 1411750000,
    areaKm2: 9596961,
    bounds: {
      west: 73.55, // Xinjiang border
      south: 18.15, // Hainan Island
      east: 134.77, // Fuyuan, Heilongjiang
      north: 53.56, // Mohe, Heilongjiang
    },
    centroid: { latitude: 35.8617, longitude: 104.1954 },
    description: 'Country in East Asia and the worlds second-most populous country, spanning five geographical time zones.',
    descriptionPt: 'País no leste asiático com vasta extensão territorial e enorme diversidade de biomas e relevos.',
    source: NATURAL_EARTH_PROVENANCE,
  },

  // 13. INDIA
  {
    id: 'india',
    name: 'India',
    namePt: 'Índia',
    officialName: 'Republic of India',
    iso2: 'IN',
    iso3: 'IND',
    aliases: ['india', 'índia', 'bharat', 'in', 'ind', 'republic of india'],
    capital: 'New Delhi',
    capitalCoordinates: { latitude: 28.6139, longitude: 77.209 },
    continent: 'Asia',
    population: 1428627663,
    areaKm2: 3287263,
    bounds: {
      west: 68.12, // Ghuar Mota, Gujarat
      south: 8.08, // Kanyakumari (6.75 at Indira Point)
      east: 97.42, // Kibithu, Arunachal Pradesh
      north: 35.5, // Kashmir northern reaches
    },
    centroid: { latitude: 20.5937, longitude: 78.9629 },
    description: 'Most populous country in the world, bounded by the Indian Ocean on the south, Arabian Sea on the southwest, and Bay of Bengal on the southeast.',
    descriptionPt: 'País mais populoso do mundo, banhado pelo Oceano Índico ao sul, Mar da Arábia a sudoeste e Baía de Bengala a sudeste.',
    source: NATURAL_EARTH_PROVENANCE,
  },

  // 14. AUSTRALIA
  {
    id: 'australia',
    name: 'Australia',
    namePt: 'Austrália',
    officialName: 'Commonwealth of Australia',
    iso2: 'AU',
    iso3: 'AUS',
    aliases: [
      'australia',
      'austrália',
      'au',
      'aus',
      'commonwealth of australia',
      'oz',
    ],
    capital: 'Canberra',
    capitalCoordinates: { latitude: -35.2809, longitude: 149.13 },
    continent: 'Oceania',
    population: 26638544,
    areaKm2: 7692024,
    bounds: {
      west: 113.15, // Steep Point, WA
      south: -43.65, // South East Cape, Tasmania
      east: 153.64, // Cape Byron, NSW
      north: -10.68, // Cape York, QLD
    },
    centroid: { latitude: -25.2744, longitude: 133.7751 },
    description: 'Sovereign country comprising the mainland of the Australian continent, the island of Tasmania, and numerous smaller islands.',
    descriptionPt: 'País soberano que compreende o continente australiano, a ilha da Tasmânia e diversas ilhas adjacentes.',
    source: NATURAL_EARTH_PROVENANCE,
  },

  // 15. NEW ZEALAND
  {
    id: 'new_zealand',
    name: 'New Zealand',
    namePt: 'Nova Zelândia',
    officialName: 'New Zealand',
    iso2: 'NZ',
    iso3: 'NZL',
    aliases: ['nova zelandia', 'nova zelândia', 'new zealand', 'nz', 'nzl', 'aotearoa'],
    capital: 'Wellington',
    capitalCoordinates: { latitude: -41.2865, longitude: 174.7762 },
    continent: 'Oceania',
    population: 5228100,
    areaKm2: 268021,
    bounds: {
      west: 166.42, // Cape Lovitt, South Island
      south: -47.28, // Stewart Island / Rakiura
      east: 178.55, // East Cape, North Island
      north: -34.42, // Surville Cliffs, North Island
    },
    centroid: { latitude: -40.9006, longitude: 174.886 },
    description: 'Island country in the southwestern Pacific Ocean consisting of two main landmasses — the North Island and South Island — and over 700 smaller islands.',
    descriptionPt: 'País insular no sudoeste do Oceano Pacífico compreendendo duas ilhas principais (Norte e Sul) e centenas de ilhotas.',
    source: NATURAL_EARTH_PROVENANCE,
  },

  // 16. RUSSIA
  {
    id: 'russia',
    name: 'Russia',
    namePt: 'Rússia',
    officialName: 'Russian Federation',
    iso2: 'RU',
    iso3: 'RUS',
    aliases: ['russia', 'rússia', 'ru', 'rus', 'russian federation', 'federacao russa'],
    capital: 'Moscow',
    capitalCoordinates: { latitude: 55.7558, longitude: 37.6173 },
    continent: 'Europe / Asia',
    population: 144236933,
    areaKm2: 17098246,
    bounds: {
      west: 19.64, // Kaliningrad (mainland west ~27.3)
      south: 41.19, // Dagestan
      east: 180.0, // Crossing antimeridian at Chukotka
      north: 77.72, // Cape Chelyuskin (Franz Josef Land ~81.8)
    },
    centroid: { latitude: 61.524, longitude: 105.3188 },
    description: 'Largest country in the world by area, extending across eleven time zones from Eastern Europe to the Pacific Ocean.',
    descriptionPt: 'Maior país do mundo em extensão territorial, estendendo-se por onze fusos horários do leste europeu ao Oceano Pacífico.',
    source: NATURAL_EARTH_PROVENANCE,
  },

  // 17. CHILE
  {
    id: 'chile',
    name: 'Chile',
    namePt: 'Chile',
    officialName: 'Republic of Chile',
    iso2: 'CL',
    iso3: 'CHL',
    aliases: ['chile', 'cl', 'chl', 'republica de chile'],
    capital: 'Santiago',
    capitalCoordinates: { latitude: -33.4489, longitude: -70.6693 },
    continent: 'South America',
    population: 19603733,
    areaKm2: 756102,
    bounds: {
      west: -75.64, // Taitao Peninsula
      south: -56.0, // Cape Horn / Wollaston Islands
      east: -66.42, // Tierra del Fuego east
      north: -17.5, // Visviri, Arica
    },
    centroid: { latitude: -35.6751, longitude: -71.543 },
    description: 'Long, narrow country along the western edge of South America, with more than 6,000km of Pacific Ocean coastline.',
    descriptionPt: 'País longo e estreito situado na faixa ocidental da América do Sul, com mais de 6.000 km de costa pacífica.',
    source: NATURAL_EARTH_PROVENANCE,
  },

  // 18. INDONESIA
  {
    id: 'indonesia',
    name: 'Indonesia',
    namePt: 'Indonésia',
    officialName: 'Republic of Indonesia',
    iso2: 'ID',
    iso3: 'IDN',
    aliases: ['indonesia', 'indonésia', 'id', 'idn', 'republic of indonesia', 'nusantara'],
    capital: 'Jakarta',
    capitalCoordinates: { latitude: -6.2088, longitude: 106.8456 },
    continent: 'Asia',
    population: 277534122,
    areaKm2: 1904569,
    bounds: {
      west: 95.0, // Sabang, Weh Island, Sumatra
      south: -11.0, // Rote Island, East Nusa Tenggara
      east: 141.02, // Merauke, Papua
      north: 5.9, // Miangas Island, North Sulawesi
    },
    centroid: { latitude: -0.7893, longitude: 113.9213 },
    description: 'Largest archipelagic country in the world consisting of over 17,000 islands, spanning between the Indian and Pacific Oceans.',
    descriptionPt: 'Maior país arquipélago do mundo, composto por mais de 17.000 ilhas espalhadas entre os oceanos Índico e Pacífico.',
    source: NATURAL_EARTH_PROVENANCE,
  },

  // 19. NORWAY
  {
    id: 'norway',
    name: 'Norway',
    namePt: 'Noruega',
    officialName: 'Kingdom of Norway',
    iso2: 'NO',
    iso3: 'NOR',
    aliases: ['noruega', 'norway', 'norge', 'noreg', 'no', 'nor', 'reino da noruega'],
    capital: 'Oslo',
    capitalCoordinates: { latitude: 59.9139, longitude: 10.7522 },
    continent: 'Europe',
    population: 5550000,
    areaKm2: 385207,
    bounds: {
      west: 4.5, // Sula / Utvær
      south: 57.96, // Lindesnes
      east: 31.17, // Vardø, Finnmark
      north: 71.18, // Knivskjellodden / North Cape
    },
    centroid: { latitude: 60.472, longitude: 8.4689 },
    description: 'Nordic country comprising the western and northernmost portion of the Scandinavian Peninsula, known for its dramatic fjords and arctic coast.',
    descriptionPt: 'País nórdico que compreende a porção ocidental e setentrional da Península Escandinava, célebre por seus fiordes e litoral recortado.',
    source: NATURAL_EARTH_PROVENANCE,
  },

  // 20. ICELAND
  {
    id: 'iceland',
    name: 'Iceland',
    namePt: 'Islândia',
    officialName: 'Iceland',
    iso2: 'IS',
    iso3: 'ISL',
    aliases: ['islandia', 'islândia', 'iceland', 'ísland', 'is', 'isl'],
    capital: 'Reykjavik',
    capitalCoordinates: { latitude: 64.1466, longitude: -21.9426 },
    continent: 'Europe',
    population: 393600,
    areaKm2: 103000,
    bounds: {
      west: -24.53, // Bjargtangar
      south: 63.39, // Surtsey / Vík
      east: -13.5, // Gerpir
      north: 66.56, // Rifstangi / Grimsey
    },
    centroid: { latitude: 64.9631, longitude: -19.0208 },
    description: 'Nordic island country defined by its volcanic geology, geothermal springs, geysers, and expansive ice caps.',
    descriptionPt: 'País insular nórdico definido por sua geologia vulcânica, fontes geotérmicas, gêiseres e extensas calotas glaciais.',
    source: NATURAL_EARTH_PROVENANCE,
  },

  // Additional major nations
  {
    id: 'united_kingdom',
    name: 'United Kingdom',
    namePt: 'Reino Unido',
    officialName: 'United Kingdom of Great Britain and Northern Ireland',
    iso2: 'GB',
    iso3: 'GBR',
    aliases: ['reino unido', 'united kingdom', 'uk', 'gb', 'gbr', 'gra bretanha', 'england', 'inglaterra'],
    capital: 'London',
    capitalCoordinates: { latitude: 51.5074, longitude: -0.1278 },
    continent: 'Europe',
    population: 67736802,
    areaKm2: 242495,
    bounds: { west: -8.65, south: 49.86, east: 1.77, north: 60.85 },
    centroid: { latitude: 55.3781, longitude: -3.436 },
    description: 'Island nation in northwestern Europe comprising England, Scotland, Wales and Northern Ireland.',
    descriptionPt: 'Nação insular no noroeste da Europa compreendendo Inglaterra, Escócia, País de Gales e Irlanda do Norte.',
    source: NATURAL_EARTH_PROVENANCE,
  },
  {
    id: 'italy',
    name: 'Italy',
    namePt: 'Itália',
    officialName: 'Italian Republic',
    iso2: 'IT',
    iso3: 'ITA',
    aliases: ['italia', 'itália', 'italy', 'it', 'ita', 'republica italiana'],
    capital: 'Rome',
    capitalCoordinates: { latitude: 41.9028, longitude: 12.4964 },
    continent: 'Europe',
    population: 58870762,
    areaKm2: 301340,
    bounds: { west: 6.63, south: 35.49, east: 18.52, north: 47.09 },
    centroid: { latitude: 41.8719, longitude: 12.5674 },
    description: 'Peninsular country in Southern Europe with a boot-shaped territory extending into the Mediterranean Sea.',
    descriptionPt: 'País peninsular no sul da Europa banhado pelo Mar Mediterrâneo.',
    source: NATURAL_EARTH_PROVENANCE,
  },
  {
    id: 'mexico',
    name: 'Mexico',
    namePt: 'México',
    officialName: 'United Mexican States',
    iso2: 'MX',
    iso3: 'MEX',
    aliases: ['mexico', 'méxico', 'mx', 'mex', 'estados unidos mexicanos'],
    capital: 'Mexico City',
    capitalCoordinates: { latitude: 19.4326, longitude: -99.1332 },
    continent: 'North America',
    population: 129388467,
    areaKm2: 1964375,
    bounds: { west: -118.4, south: 14.53, east: -86.7, north: 32.72 },
    centroid: { latitude: 23.6345, longitude: -102.5528 },
    description: 'Country in the southern portion of North America, bordered by the United States to the north and the Pacific Ocean to the south.',
    descriptionPt: 'País na América do Norte, limitado ao norte pelos Estados Unidos e ao sul pelo Oceano Pacífico.',
    source: NATURAL_EARTH_PROVENANCE,
  },
  {
    id: 'south_africa',
    name: 'South Africa',
    namePt: 'África do Sul',
    officialName: 'Republic of South Africa',
    iso2: 'ZA',
    iso3: 'ZAF',
    aliases: ['africa do sul', 'áfrica do sul', 'south africa', 'za', 'zaf'],
    capital: 'Pretoria',
    capitalCoordinates: { latitude: -25.7479, longitude: 28.2293 },
    continent: 'Africa',
    population: 60414495,
    areaKm2: 1221037,
    bounds: { west: 16.45, south: -34.83, east: 32.89, north: -22.13 },
    centroid: { latitude: -30.5595, longitude: 22.9375 },
    description: 'Southernmost country in Africa, with coastlines on both the Atlantic and Indian Oceans.',
    descriptionPt: 'País mais meridional da África, com costas nos oceanos Atlântico e Índico.',
    source: NATURAL_EARTH_PROVENANCE,
  },
  {
    id: 'egypt',
    name: 'Egypt',
    namePt: 'Egito',
    officialName: 'Arab Republic of Egypt',
    iso2: 'EG',
    iso3: 'EGY',
    aliases: ['egito', 'egypt', 'eg', 'egy', 'republica arabe do egito', 'misr'],
    capital: 'Cairo',
    capitalCoordinates: { latitude: 30.0444, longitude: 31.2357 },
    continent: 'Africa',
    population: 112716598,
    areaKm2: 1002450,
    bounds: { west: 24.7, south: 22.0, east: 36.9, north: 31.67 },
    centroid: { latitude: 26.8206, longitude: 30.8025 },
    description: 'Transcontinental country linking northeast Africa with the Middle East, dating to the period of the pharaohs.',
    descriptionPt: 'País transcontinental ligando o nordeste da África ao Oriente Médio, com rica história milenar ao longo do Nilo.',
    source: NATURAL_EARTH_PROVENANCE,
  },
  {
    id: 'ecuador',
    name: 'Ecuador',
    namePt: 'Equador',
    officialName: 'Republic of Ecuador',
    iso2: 'EC',
    iso3: 'ECU',
    aliases: [
      'equador',
      'ecuador',
      'ec',
      'ecu',
      'republica del ecuador',
      'republic of ecuador',
      'galapagos',
    ],
    capital: 'Quito',
    capitalCoordinates: { latitude: -0.1807, longitude: -78.4678 },
    continent: 'South America',
    population: 18190484,
    areaKm2: 283561,
    bounds: {
      west: -91.66, // Galápagos Islands (Isabela / Fernandina)
      south: -4.99, // Loja / Zamora-Chinchipe border
      east: -75.25, // Sucumbíos / Orellana Amazonia
      north: 1.46, // Esmeraldas / Carchi northern border
    },
    centroid: { latitude: -1.8312, longitude: -78.1834 },
    description: 'Northwestern South American country straddling the Equator, encompassing the Amazon Basin, the Andes Mountains, the Pacific coast, and the Galápagos archipelago.',
    descriptionPt: 'País no noroeste da América do Sul atravessado pela linha do Equador, abrangendo a Amazônia, a Cordilheira dos Andes, a costa do Pacífico e o arquipélago de Galápagos.',
    source: NATURAL_EARTH_PROVENANCE,
  },
  {
    id: 'fiji',
    name: 'Fiji',
    namePt: 'Fiji',
    officialName: 'Republic of Fiji',
    iso2: 'FJ',
    iso3: 'FJI',
    aliases: ['fiji', 'fj', 'fji', 'republic of fiji', 'viti'],
    capital: 'Suva',
    capitalCoordinates: { latitude: -18.1248, longitude: 178.4501 },
    continent: 'Oceania',
    population: 929766,
    areaKm2: 18274,
    bounds: {
      west: 177.0, // Western Yasawa / Mamanuca Islands
      south: -21.71, // Ono-i-Lau
      east: -178.42, // Lau archipelago crossing the 180° antimeridian
      north: -12.48, // Rotuma
    },
    centroid: { latitude: -17.7134, longitude: 178.065 },
    description: 'Archipelagic nation in Melanesia comprising more than 330 islands spanning across the 180th meridian in the South Pacific Ocean.',
    descriptionPt: 'Nação arquipelágica na Melanésia composta por mais de 330 ilhas que cruzam o antimeridiano de 180° no Pacífico Sul.',
    source: NATURAL_EARTH_PROVENANCE,
  },
];

export const GLOBAL_COUNTRIES: CountryRecord[] = RAW_GLOBAL_COUNTRIES.map((country) => ({
  ...country,
  geometry: getCountryGeoJsonGeometry(country.id),
}));

/**
 * Normalizes search text by removing diacritics, punctuation, and extra spaces.
 */
export function normalizeSearchToken(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // remove accents
    .replace(/[^a-z0-9\s]/g, '') // remove non-alphanumeric
    .trim();
}
