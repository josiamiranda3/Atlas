import * as Cesium from 'cesium';
import { generateOrbitalTrack, OrbitalObject } from '@/data-access/space/issAdapter';
import { ManagedEntityRegistry, attachEntityMetadata } from '../utils/cesiumEntityUtils';
import { isFiniteLatLon } from '../utils/cesiumValidation';

const ORBITAL_COLOR_MAP: Record<string, string> = {
  iss: '#36D6E8',
  css: '#F59E0B',
  hst: '#A855F7',
};

const ORBITAL_INCLINATION_MAP: Record<string, number> = {
  iss: 51.64,
  css: 41.47,
  hst: 28.47,
};

/**
 * Manages 3D orbital objects (ISS, Tiangong CSS, Hubble HST),
 * their orbital tracks, nadir points, and nadir tether lines.
 */
export class OrbitalEntityManager {
  private readonly registry: ManagedEntityRegistry;

  constructor(viewer: Cesium.Viewer) {
    this.registry = new ManagedEntityRegistry(viewer);
  }

  get ownedEntityCount(): number {
    return this.registry.size;
  }

  getOwnedKeys(): string[] {
    return this.registry.keys();
  }

  update(objects: OrbitalObject[]): void {
    if (!objects || objects.length === 0) {
      this.registry.clear();
      return;
    }

    const activeIds = new Set(objects.map((o) => o.id));

    // Remove entities belonging to orbital objects no longer in the dataset
    for (const key of this.registry.keys()) {
      const objectId = key.split('_')[0];
      if (!activeIds.has(objectId)) {
        this.registry.remove(key);
      }
    }

    objects.forEach((obj) => {
      if (!obj || !obj.id || !isFiniteLatLon(obj.latitude, obj.longitude)) return;

      const orbitalCartesian = Cesium.Cartesian3.fromDegrees(
        obj.longitude,
        obj.latitude,
        obj.altitudeKm * 1000
      );
      const nadirCartesian = Cesium.Cartesian3.fromDegrees(obj.longitude, obj.latitude, 0);

      const hexColor = ORBITAL_COLOR_MAP[obj.id] || '#00E5FF';
      const cesiumColor = Cesium.Color.fromCssColorString(hexColor);

      // 1. Orbital marker in 3D space
      const marker = this.registry.add(`${obj.id}_marker`, {
        id: `orbital_marker_${obj.id}`,
        position: orbitalCartesian,
        point: {
          pixelSize: 15,
          color: cesiumColor,
          outlineColor: Cesium.Color.WHITE,
          outlineWidth: 3,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        },
        label: {
          text: `🛰️ ${obj.name.split(' (')[0]} (${Math.round(obj.altitudeKm)} km | ${obj.velocityKmh.toLocaleString()} km/h)`,
          font: 'bold 11px Space Grotesk, sans-serif',
          fillColor: cesiumColor,
          outlineColor: Cesium.Color.BLACK,
          outlineWidth: 3,
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          pixelOffset: new Cesium.Cartesian2(0, -18),
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        },
      });
      if (marker) {
        attachEntityMetadata(marker, '_orbitalObject', obj);
      }

      // 2. Orbital track projection around globe using object-specific inclination
      const inclination = ORBITAL_INCLINATION_MAP[obj.id] ?? 51.64;
      const trackPoints = generateOrbitalTrack(obj.latitude, obj.longitude, inclination);
      const cartesianTrack = trackPoints.map((pt) =>
        Cesium.Cartesian3.fromDegrees(pt.longitude, pt.latitude, obj.altitudeKm * 1000)
      );

      this.registry.add(`${obj.id}_track`, {
        id: `orbital_track_${obj.id}`,
        polyline: {
          positions: cartesianTrack,
          width: 2,
          material: new Cesium.PolylineDashMaterialProperty({
            color: cesiumColor.withAlpha(0.6),
            dashLength: 16.0,
          }),
        },
      });

      // 3. Sub-satellite ground point nadir indicator on Earth surface
      this.registry.add(`${obj.id}_nadirPoint`, {
        id: `orbital_nadir_pt_${obj.id}`,
        position: nadirCartesian,
        point: {
          pixelSize: 6,
          color: cesiumColor.withAlpha(0.7),
          outlineColor: Cesium.Color.WHITE.withAlpha(0.8),
          outlineWidth: 1.5,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        },
      });

      // 4. Subtle tether line connecting 3D orbital object to sub-satellite nadir point
      this.registry.add(`${obj.id}_nadirLine`, {
        id: `orbital_nadir_line_${obj.id}`,
        polyline: {
          positions: [orbitalCartesian, nadirCartesian],
          width: 1,
          material: new Cesium.PolylineDashMaterialProperty({
            color: cesiumColor.withAlpha(0.35),
            dashLength: 8.0,
          }),
        },
      });
    });
  }

  clear(): void {
    this.registry.clear();
  }

  dispose(): void {
    this.registry.clear();
  }
}
