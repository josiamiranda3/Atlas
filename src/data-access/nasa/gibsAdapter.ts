import { DataProvenance } from '@/types/geospatial';

export interface GibsLayerDefinition {
  id: string;
  title: string;
  layerName: string;
  format: 'image/jpeg' | 'image/png';
  tileMatrixSet: string;
  maxLevel: number;
  timeResolution: 'daily' | 'subdaily' | 'static';
  hasAlpha: boolean;
  abstract: string;
  source: DataProvenance;
}

export const GIBS_SUPPORTED_LAYERS: Record<string, GibsLayerDefinition> = {
  'MODIS_Terra_CorrectedReflectance_TrueColor': {
    id: 'nasa-gibs-modis-truecolor',
    title: 'MODIS Terra Corrected Reflectance (True Color)',
    layerName: 'MODIS_Terra_CorrectedReflectance_TrueColor',
    format: 'image/jpeg',
    tileMatrixSet: 'GoogleMapsCompatible_Level9',
    maxLevel: 9,
    timeResolution: 'daily',
    hasAlpha: false,
    abstract: 'Natural-color imagery as seen by human eyes, processed from MODIS bands 1, 4, and 3 on the Terra satellite.',
    source: {
      provider: 'NASA EOSDIS GIBS',
      sourceUrl: 'https://nasa-gibs.github.io/gibs-api-docs/',
      retrievedAt: new Date().toISOString(),
      attribution: 'NASA GIBS / MODIS Terra',
    },
  },
  'VIIRS_CityLights_2012': {
    id: 'nasa-gibs-viirs-night-lights',
    title: 'VIIRS Earth at Night (City Lights 2012)',
    layerName: 'VIIRS_CityLights_2012',
    format: 'image/jpeg',
    tileMatrixSet: 'GoogleMapsCompatible_Level8',
    maxLevel: 8,
    timeResolution: 'static',
    hasAlpha: false,
    abstract: 'Global composite of nighttime lights assembled from Suomi NPP Day/Night Band observations.',
    source: {
      provider: 'NASA / NOAA Suomi NPP',
      sourceUrl: 'https://nasa-gibs.github.io/gibs-api-docs/',
      retrievedAt: new Date().toISOString(),
      attribution: 'NASA / NOAA Suomi NPP VIIRS',
    },
  },
  'MODIS_Terra_Thermal_Anomalies_All': {
    id: 'nasa-gibs-thermal-anomalies',
    title: 'MODIS Terra Fires and Thermal Anomalies',
    layerName: 'MODIS_Terra_Thermal_Anomalies_All',
    format: 'image/png',
    tileMatrixSet: '2km',
    maxLevel: 7,
    timeResolution: 'daily',
    hasAlpha: true,
    abstract: 'Daily thermal infrared anomaly detections representing active vegetation fires and volcano hot spots.',
    source: {
      provider: 'NASA FIRMS / GIBS',
      sourceUrl: 'https://firms.modaps.eosdis.nasa.gov/',
      retrievedAt: new Date().toISOString(),
      attribution: 'NASA FIRMS',
    },
  },
};

export interface TimelineMilestone {
  id: string;
  title: string;
  region: string;
  latitude: number;
  longitude: number;
  altitude: number;
  description: string;
  dates: {
    year: number;
    date: string;
    description: string;
  }[];
}

export const TIMELINE_MILESTONES: TimelineMilestone[] = [
  {
    id: 'aral_sea',
    title: 'Aral Sea Desiccation',
    region: 'Central Asia (Kazakhstan / Uzbekistan)',
    latitude: 45.0,
    longitude: 59.5,
    altitude: 700000,
    description: 'Formerly the fourth-largest lake in the world, the Aral Sea began shrinking in the 1960s after Soviet irrigation diversion projects.',
    dates: [
      { year: 2000, date: '2000-08-25', description: 'Initial MODIS satellite observations: North and South basins still partially intact.' },
      { year: 2014, date: '2014-08-19', description: 'Eastern basin of South Aral completely desiccated for the first time in modern records.' },
      { year: 2024, date: '2024-07-28', description: 'North Aral stabilized by Kokaral Dam while South Aralkum desert expands.' },
    ],
  },
  {
    id: 'amazon_rondonia',
    title: 'Amazon Deforestation & Settlement Patterns',
    region: 'Rondônia, Brazil',
    latitude: -10.5,
    longitude: -62.8,
    altitude: 600000,
    description: 'Observation of the distinctive "fishbone" deforestation pattern caused by road construction and agricultural clearing across the Amazon rainforest.',
    dates: [
      { year: 2000, date: '2000-07-15', description: 'Early fishbone settlement patterns along BR-364 corridor.' },
      { year: 2012, date: '2012-08-10', description: 'Significant reduction in clearing rate following satellite-based DETER enforcement.' },
      { year: 2024, date: '2024-08-01', description: 'Contiguous cleared pasture corridors and forest fragments.' },
    ],
  },
  {
    id: 'lake_urmia',
    title: 'Lake Urmia Saline Lake Shrinkage',
    region: 'Northwestern Iran',
    latitude: 37.7,
    longitude: 45.3,
    altitude: 500000,
    description: 'Endorheic salt lake in Iran that shrank to 10% of its former size due to regional drought and extensive dam construction on feeder rivers.',
    dates: [
      { year: 2002, date: '2002-09-01', description: 'Expansive turquoise brine body spanning north and south basins.' },
      { year: 2015, date: '2015-08-20', description: 'Extreme desiccation with reddish halophilic algae and exposed salt crusts.' },
      { year: 2024, date: '2024-06-15', description: 'Partial seasonal replenishment and salt plains.' },
    ],
  },
];
