import * as Cesium from 'cesium';
import { MeasurementPoint } from '@/types/geospatial';
import { ManagedEntityRegistry } from '../utils/cesiumEntityUtils';
import { isFiniteLatLon } from '../utils/cesiumValidation';

/**
 * Manages active measurement geometry entities (vertex markers, polyline path, area polygon).
 */
export class MeasurementEntityManager {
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

  update(activePoints: MeasurementPoint[], measurementMode: 'distance' | 'area' | 'idle'): void {
    this.registry.clear();

    if (!activePoints || activePoints.length === 0) return;

    const validPoints = activePoints.filter((pt) => isFiniteLatLon(pt.latitude, pt.longitude));
    if (validPoints.length === 0) return;

    const cartesianPositions = validPoints.map((pt) =>
      Cesium.Cartesian3.fromDegrees(pt.longitude, pt.latitude, (pt.altitude || 0) + 10)
    );

    // 1. Vertex points
    validPoints.forEach((pt, idx) => {
      this.registry.add(`vertex_${idx}`, {
        id: `measurement_vertex_${idx}`,
        position: Cesium.Cartesian3.fromDegrees(
          pt.longitude,
          pt.latitude,
          (pt.altitude || 0) + 10
        ),
        point: {
          pixelSize: 8,
          color: Cesium.Color.fromCssColorString('#36D6E8'),
          outlineColor: Cesium.Color.WHITE,
          outlineWidth: 2,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        },
        label: {
          text: `V${idx + 1}`,
          font: '10px JetBrains Mono, monospace',
          fillColor: Cesium.Color.WHITE,
          outlineColor: Cesium.Color.BLACK,
          outlineWidth: 2,
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          pixelOffset: new Cesium.Cartesian2(0, -12),
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        },
      });
    });

    // 2. Polyline path
    if (cartesianPositions.length >= 2) {
      this.registry.add('line', {
        id: 'measurement_line',
        polyline: {
          positions: cartesianPositions,
          width: 3,
          material: new Cesium.PolylineGlowMaterialProperty({
            glowPower: 0.25,
            color: Cesium.Color.fromCssColorString('#36D6E8'),
          }),
          clampToGround: true,
        },
      });
    }

    // 3. Area polygon (terrain-compatible with outline: false)
    if (measurementMode === 'area' && cartesianPositions.length >= 3) {
      this.registry.add('polygon', {
        id: 'measurement_polygon',
        polygon: {
          hierarchy: new Cesium.PolygonHierarchy(cartesianPositions),
          material: Cesium.Color.fromCssColorString('#56D6A0').withAlpha(0.25),
          outline: false,
        },
      });
    }
  }

  /**
   * Builds a clean GeoJSON representation of the active measurement geometry for export.
   */
  toGeoJson(
    activePoints: MeasurementPoint[],
    measurementMode: 'distance' | 'area' | 'idle'
  ): Record<string, unknown> | null {
    const validPoints = activePoints.filter((pt) => isFiniteLatLon(pt.latitude, pt.longitude));
    if (validPoints.length === 0) return null;

    const coords = validPoints.map((pt) => [pt.longitude, pt.latitude, pt.altitude || 0]);
    if (measurementMode === 'area' && coords.length >= 3) {
      return {
        type: 'Feature',
        properties: { mode: 'area', vertexCount: coords.length },
        geometry: {
          type: 'Polygon',
          coordinates: [[...coords, coords[0]]],
        },
      };
    }

    if (coords.length >= 2) {
      return {
        type: 'Feature',
        properties: { mode: 'distance', vertexCount: coords.length },
        geometry: {
          type: 'LineString',
          coordinates: coords,
        },
      };
    }

    return {
      type: 'Feature',
      properties: { mode: measurementMode, vertexCount: 1 },
      geometry: {
        type: 'Point',
        coordinates: coords[0],
      },
    };
  }

  clear(): void {
    this.registry.clear();
  }

  dispose(): void {
    this.registry.clear();
  }
}
