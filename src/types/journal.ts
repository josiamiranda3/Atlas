import { GeoCoordinates, CameraState } from './geospatial';

export interface JournalBookmark {
  id: string;
  title: string;
  notes: string;
  tags: string[];
  category: 'observation' | 'field-study' | 'geology' | 'weather' | 'expedition';
  coordinates: GeoCoordinates;
  cameraState: CameraState;
  activeLayers?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface JournalCollection {
  id: string;
  title: string;
  description: string;
  bookmarks: JournalBookmark[];
  createdAt: string;
}
