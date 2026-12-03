/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GeographicBounds } from '@/types/geospatial';
import { ContinentGeometry, GLOBAL_CONTINENTS, getContinentById } from '@/data-access/geography/continentDataset';
import { useExplorerStore } from '@/stores/explorerStore';
import { useGeographicSelectionStore } from '@/stores/useGeographicSelectionStore';
import { computeFrameForTerritorialGeometry } from './territorialGeometryUtils';

export interface ViewportFittingOptions {
  viewportWidth?: number;
  viewportHeight?: number;
  leftPanelWidth?: number;
  rightPanelWidth?: number;
  isLeftPanelOpen?: boolean;
  isRightPanelOpen?: boolean;
  paddingFactor?: number;
  pitch?: number;
  duration?: number;
  fillRatio?: number;
}

export interface ContinentFittingResult {
  continent: ContinentGeometry;
  latitude: number;
  longitude: number;
  altitude: number;
  heading: number;
  pitch: number;
  bounds: GeographicBounds;
  duration: number;
}

export class ContinentNavigationService {
  /**
   * Retrieves continent geometry by identifier or localized name.
   */
  static getContinentGeometry(continentId: string): ContinentGeometry | null {
    return getContinentById(continentId) || null;
  }

  /**
   * Calculates the complete geographic bounding extent for a continent.
   */
  static calculateContinentBounds(continentId: string): GeographicBounds | null {
    const continent = this.getContinentGeometry(continentId);
    if (!continent) return null;
    return { ...continent.bounds };
  }

  /**
   * Calculates optimal Cesium camera destination for framing a continent from its
   * real MultiPolygon GeoJSON geometry, compensating for docked sidebars, top/bottom bars,
   * ellipsoid curvature, and viewport aspect ratio.
   */
  static fitContinentOnGlobe(
    continentId: string,
    options: ViewportFittingOptions = {}
  ): ContinentFittingResult | null {
    const continent = this.getContinentGeometry(continentId);
    if (!continent) return null;

    const { bounds } = continent;
    const pitch = options.pitch ?? continent.recommendedPitch ?? -80;
    const duration = options.duration ?? 2.4;

    // Special Polar-aware framing for Antarctica
    if (continent.id === 'antarctica') {
      return {
        continent,
        latitude: -90.0,
        longitude: 0.0,
        altitude: 14500000,
        heading: 0,
        pitch: -90,
        bounds,
        duration,
      };
    }

    // Derive fill ratio (allow optional legacy paddingFactor override cleanly)
    const defaultFill = options.fillRatio ?? (options.paddingFactor ? Math.min(0.98, 1.24 / options.paddingFactor) : 0.96);

    const frame = computeFrameForTerritorialGeometry({
      bounds,
      geometry: continent.geometry,
      viewportWidth: options.viewportWidth,
      viewportHeight: options.viewportHeight,
      leftPanelWidth: options.leftPanelWidth,
      rightPanelWidth: options.rightPanelWidth,
      isLeftPanelOpen: options.isLeftPanelOpen,
      isRightPanelOpen: options.isRightPanelOpen,
      topInset: 40,
      bottomInset: 24,
      pitch,
      fillRatio: defaultFill,
      minAltitude: 4200000,
      maxAltitude: 16500000,
      applyPanelShift: true,
    });

    // Account for oblique pitch vertical projection when reporting ellipsoid camera altitude
    const pitchSin = Math.sin(Math.abs((pitch * Math.PI) / 180));
    const reportedAltitude = Math.round(frame.altitude * Math.max(0.85, pitchSin));

    return {
      continent,
      latitude: Number(frame.latitude.toFixed(3)),
      longitude: Number(frame.longitude.toFixed(3)),
      altitude: Math.max(4200000, Math.min(reportedAltitude, 16500000)),
      heading: 0,
      pitch,
      bounds,
      duration,
    };
  }

  /**
   * Navigates the globe camera to fully frame the requested continent without clipping.
   * Highlights the continent first so UI inset calculations match the live ContextualPanel state.
   */
  static flyToContinent(continentId: string, options: ViewportFittingOptions = {}): ContinentFittingResult | null {
    const continent = this.getContinentGeometry(continentId);
    if (!continent) {
      console.warn(`[ContinentNavigation] Could not resolve continent: ${continentId}`);
      return null;
    }

    this.highlightContinent(continentId);

    const fitting = this.fitContinentOnGlobe(continentId, options);
    if (!fitting) return null;

    if (fitting.continent.id === 'antarctica' || fitting.pitch <= -88) {
      useExplorerStore.getState().flyTo(
        fitting.latitude,
        fitting.longitude,
        fitting.altitude,
        fitting.heading,
        fitting.pitch,
        fitting.duration
      );
    } else {
      useExplorerStore.getState().flyToBounds(fitting.bounds, {
        pitch: fitting.pitch,
        duration: fitting.duration,
        latitude: fitting.latitude,
        longitude: fitting.longitude,
        altitude: fitting.altitude,
      });
    }

    return fitting;
  }

  /**
   * Highlights the selected continent boundary and sets the selection in the global store.
   */
  static highlightContinent(continentId: string): void {
    const continent = this.getContinentGeometry(continentId);
    if (!continent) return;

    useGeographicSelectionStore.getState().setSelectedContinent(continent);
  }

  /**
   * Clears active continent highlight and resets selection.
   */
  static clearContinentHighlight(): void {
    useGeographicSelectionStore.getState().setSelectedContinent(null);
  }

  /**
   * Returns list of all supported continents.
   */
  static getAllContinents(): ContinentGeometry[] {
    return GLOBAL_CONTINENTS;
  }
}
