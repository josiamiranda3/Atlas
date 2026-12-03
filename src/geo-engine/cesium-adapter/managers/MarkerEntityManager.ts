import * as Cesium from 'cesium';
import { MarkerCategory, MarkerItem } from '@/stores/useMarkerStore';
import { ManagedEntityRegistry, attachEntityMetadata } from '../utils/cesiumEntityUtils';
import { isFiniteLatLon } from '../utils/cesiumValidation';

/**
 * Manages Smart Geographic Location Markers (search results, saved journal markers, custom pins).
 * Owns only marker entities created through its registry.
 */
export class MarkerEntityManager {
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

  update(
    markers: MarkerItem[],
    categoryVisibility: Record<MarkerCategory, boolean>,
    activeFocusedMarkerId: string | null
  ): void {
    this.registry.clear();

    if (!markers || markers.length === 0) return;

    const seenIds = new Set<string>();
    const activeMarkers = markers.filter(
      (m) => m && m.id && m.visible && categoryVisibility[m.category]
    );

    activeMarkers.forEach((marker) => {
      if (seenIds.has(marker.id)) return;
      if (!isFiniteLatLon(marker.latitude, marker.longitude)) return;
      seenIds.add(marker.id);

      const pinColor = marker.color || '#00E5FF';
      const isFocused = activeFocusedMarkerId === marker.id;

      const entity = this.registry.add(marker.id, {
        id: `smart_marker_${marker.id}`,
        position: Cesium.Cartesian3.fromDegrees(
          marker.longitude,
          marker.latitude,
          (marker.altitude || 0) + 15
        ),
        point: {
          pixelSize: isFocused ? 14 : 10,
          color: Cesium.Color.fromCssColorString(pinColor),
          outlineColor: Cesium.Color.WHITE,
          outlineWidth: 2.5,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        },
        label: {
          text: marker.label,
          font: isFocused
            ? '600 12px Space Grotesk, sans-serif'
            : '500 11px Space Grotesk, sans-serif',
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          fillColor: isFocused
            ? Cesium.Color.fromCssColorString('#00E5FF')
            : Cesium.Color.WHITE,
          outlineColor: Cesium.Color.BLACK,
          outlineWidth: 3,
          verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
          pixelOffset: new Cesium.Cartesian2(0, -14),
          distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 10000000),
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        },
      });

      if (entity) {
        attachEntityMetadata(entity, '_markerItem', marker);
      }
    });
  }

  clear(): void {
    this.registry.clear();
  }

  dispose(): void {
    this.registry.clear();
  }
}
