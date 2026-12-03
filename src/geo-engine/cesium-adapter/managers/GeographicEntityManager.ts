import * as Cesium from 'cesium';
import type * as GeoJSON from 'geojson';
import { GeographicBounds } from '@/types/geospatial';
import { ContinentGeometry } from '@/data-access/geography/continentDataset';
import { OceanFeature } from '@/data-access/geography/oceanData';
import { ManagedEntityRegistry, attachEntityMetadata } from '../utils/cesiumEntityUtils';
import {
  extractOuterRings,
  normalizePolygonRingSeam,
  splitAntimeridianPolyline,
} from '@/core/services/territorialGeometryUtils';

export interface TerritorySelectionHighlight {
  bounds?: GeographicBounds | null;
  geometry?: GeoJSON.Geometry | null;
  color?: string;
}

/**
 * Manages geographic territorial boundaries, continent geometries,
 * and ocean trench markers on the Cesium Globe using isolated sub-registries
 * so each territorial layer updates independently without affecting others.
 */
export class GeographicEntityManager {
  private readonly boundsRegistry: ManagedEntityRegistry;
  private readonly continentRegistry: ManagedEntityRegistry;
  private readonly trenchRegistry: ManagedEntityRegistry;

  constructor(viewer: Cesium.Viewer) {
    this.boundsRegistry = new ManagedEntityRegistry(viewer);
    this.continentRegistry = new ManagedEntityRegistry(viewer);
    this.trenchRegistry = new ManagedEntityRegistry(viewer);
  }

  get ownedEntityCount(): number {
    return this.boundsRegistry.size + this.continentRegistry.size + this.trenchRegistry.size;
  }

  /**
   * Renders real territorial GeoJSON polygon/multipolygon fills and terrain-clamped
   * border polylines when geometry is present, keeping neighboring countries untouched.
   * Falls back to bounding rectangle only when polygon geometry is unavailable.
   */
  updateTerritorySelection(selection?: TerritorySelectionHighlight | null): void {
    this.boundsRegistry.clear();
    if (!selection) return;

    const { geometry, bounds, color = '#00E5FF' } = selection;
    const rings = extractOuterRings(geometry);

    if (rings.length > 0) {
      const baseColor = Cesium.Color.fromCssColorString(color);

      rings.forEach((rawRing, idx) => {
        const cleanRing = normalizePolygonRingSeam(rawRing);
        if (cleanRing.length < 3) return;

        const polygonPositions = cleanRing.map(([lon, lat]) =>
          Cesium.Cartesian3.fromDegrees(lon, lat)
        );

        this.boundsRegistry.add(`territory_poly_fill_${idx}`, {
          polygon: {
            hierarchy: new Cesium.PolygonHierarchy(polygonPositions),
            material: baseColor.withAlpha(0.11),
            outline: false,
          },
        });

        // Split border polylines cleanly if any edge crosses ±180° antimeridian
        const borderSegments = splitAntimeridianPolyline(cleanRing);
        borderSegments.forEach((seg, segIdx) => {
          const linePositions = seg.map(([lon, lat]) =>
            Cesium.Cartesian3.fromDegrees(lon, lat)
          );
          this.boundsRegistry.add(`territory_poly_border_${idx}_${segIdx}`, {
            polyline: {
              positions: linePositions,
              width: 2.5,
              material: new Cesium.PolylineGlowMaterialProperty({
                glowPower: 0.18,
                color: baseColor.withAlpha(0.95),
              }),
              clampToGround: true,
            },
          });
        });
      });
      return;
    }

    if (!bounds) return;

    const rect = Cesium.Rectangle.fromDegrees(
      bounds.west,
      bounds.south,
      bounds.east,
      bounds.north
    );

    this.boundsRegistry.add('territory_fill', {
      rectangle: {
        coordinates: rect,
        material: Cesium.Color.fromCssColorString(color).withAlpha(0.08),
        outline: false,
      },
    });

    const boundaryCorners = [
      Cesium.Cartesian3.fromDegrees(bounds.west, bounds.north),
      Cesium.Cartesian3.fromDegrees(bounds.east, bounds.north),
      Cesium.Cartesian3.fromDegrees(bounds.east, bounds.south),
      Cesium.Cartesian3.fromDegrees(bounds.west, bounds.south),
      Cesium.Cartesian3.fromDegrees(bounds.west, bounds.north),
    ];

    this.boundsRegistry.add('territory_border', {
      polyline: {
        positions: boundaryCorners,
        width: 2.5,
        material: Cesium.Color.fromCssColorString(color).withAlpha(0.9),
        clampToGround: true,
      },
    });
  }

  /**
   * Backward-compatible wrapper rendering bounding rectangle fill & outline.
   */
  updateTerritoryBounds(bounds?: GeographicBounds | null): void {
    this.updateTerritorySelection(bounds ? { bounds } : null);
  }

  /**
   * Renders selected continent polygon/multipolygon fills, glowing boundary polylines, and centroid label.
   */
  updateContinent(selectedContinent: ContinentGeometry | null): void {
    this.continentRegistry.clear();
    if (!selectedContinent) return;

    const rings = extractOuterRings(selectedContinent.geometry);
    const baseColor = Cesium.Color.fromCssColorString('#00E5FF');

    rings.forEach((rawRing, idx) => {
      const cleanRing = normalizePolygonRingSeam(rawRing);
      if (cleanRing.length < 3) return;

      const cartesianPositions = cleanRing.map(([lon, lat]) =>
        Cesium.Cartesian3.fromDegrees(lon, lat)
      );

      this.continentRegistry.add(`continent_fill_${idx}`, {
        polygon: {
          hierarchy: new Cesium.PolygonHierarchy(cartesianPositions),
          material: baseColor.withAlpha(0.12),
          outline: false,
        },
      });

      const borderSegments = splitAntimeridianPolyline(cleanRing);
      borderSegments.forEach((seg, segIdx) => {
        const linePositions = seg.map(([lon, lat]) =>
          Cesium.Cartesian3.fromDegrees(lon, lat)
        );
        this.continentRegistry.add(`continent_border_${idx}_${segIdx}`, {
          polyline: {
            positions: linePositions,
            width: 3.0,
            material: new Cesium.PolylineGlowMaterialProperty({
              glowPower: 0.25,
              color: baseColor,
            }),
            clampToGround: true,
          },
        });
      });
    });

    const bounds = selectedContinent.bounds;
    let labelLat = (bounds.north + bounds.south) / 2;
    let labelLon =
      bounds.west <= bounds.east
        ? (bounds.west + bounds.east) / 2
        : ((bounds.west + bounds.east + 360) / 2) % 360;
    if (labelLon > 180) labelLon -= 360;
    if (selectedContinent.id === 'antarctica') {
      labelLat = -85.0;
      labelLon = 0.0;
    }

    this.continentRegistry.add('continent_label', {
      position: Cesium.Cartesian3.fromDegrees(labelLon, labelLat, 50000),
      label: {
        text: `🌍 ${selectedContinent.name.toUpperCase()}`,
        font: '700 13px Space Grotesk, sans-serif',
        fillColor: Cesium.Color.fromCssColorString('#00E5FF'),
        outlineColor: Cesium.Color.BLACK,
        outlineWidth: 3,
        style: Cesium.LabelStyle.FILL_AND_OUTLINE,
        verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
        distanceDisplayCondition: new Cesium.DistanceDisplayCondition(2000000, 30000000),
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
      },
    });
  }

  /**
   * Renders ocean trench points & labels when Ocean Explorer module is active.
   */
  updateOceanTrenches(isActive: boolean, trenches: OceanFeature[]): void {
    this.trenchRegistry.clear();
    if (!isActive || !trenches || trenches.length === 0) return;

    trenches.forEach((trench) => {
      const ent = this.trenchRegistry.add(`trench_${trench.id}`, {
        id: `ocean_trench_${trench.id}`,
        position: Cesium.Cartesian3.fromDegrees(trench.longitude, trench.latitude, 0),
        point: {
          pixelSize: 12,
          color: Cesium.Color.fromCssColorString('#0B70A8'),
          outlineColor: Cesium.Color.fromCssColorString('#36D6E8'),
          outlineWidth: 2,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        },
        label: {
          text: `🌊 ${trench.name} (-${trench.maxDepthMeters}m)`,
          font: '11px Space Grotesk, sans-serif',
          fillColor: Cesium.Color.fromCssColorString('#36D6E8'),
          outlineColor: Cesium.Color.BLACK,
          outlineWidth: 3,
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          pixelOffset: new Cesium.Cartesian2(0, -14),
          distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 15000000),
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        },
      });
      if (ent) {
        attachEntityMetadata(ent, '_locationFeature', trench);
      }
    });
  }

  clear(): void {
    this.boundsRegistry.clear();
    this.continentRegistry.clear();
    this.trenchRegistry.clear();
  }

  dispose(): void {
    this.clear();
  }
}
