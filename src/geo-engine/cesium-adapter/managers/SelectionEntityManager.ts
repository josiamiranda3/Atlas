import * as Cesium from 'cesium';
import { ActiveSelectionMarker } from '@/stores/useGeographicSelectionStore';
import { isNaturalEventCategory } from '@/core/services/eventDeduplicationService';
import { formatCoordinates } from '@/core/utilities/geodesic';
import { ManagedEntityRegistry } from '../utils/cesiumEntityUtils';
import { isFiniteLatLon } from '../utils/cesiumValidation';

/**
 * Manages the single persistent active geographic selection marker (center dot, halo ring, label).
 * Explicitly suppresses rendering for Natural Events & Risks so EventEntityManager remains
 * the sole authoritative renderer without creating overlapping red dots or duplicate labels.
 */
export class SelectionEntityManager {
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

  update(selectedLocationMarker: ActiveSelectionMarker | null): void {
    this.registry.clear();

    if (!selectedLocationMarker || !selectedLocationMarker.visible) return;

    const {
      latitude,
      longitude,
      altitude = 0,
      name,
      color = '#00E5FF',
      formattedCoords,
      category,
      id,
    } = selectedLocationMarker;

    if (!isFiniteLatLon(latitude, longitude)) return;

    // Suppress Section 12 entity creation completely for Natural Events & Risks:
    // EventEntityManager renders the authoritative marker, in-place selection style,
    // single highlight ring, and single label.
    if (isNaturalEventCategory(category, id)) {
      return;
    }

    const markerColor = Cesium.Color.fromCssColorString(color);
    const pos = Cesium.Cartesian3.fromDegrees(longitude, latitude, (altitude || 0) + 15);

    // 1. Center solid dot
    this.registry.add('center', {
      id: 'active_selection_center',
      position: pos,
      point: {
        pixelSize: 12,
        color: markerColor,
        outlineColor: Cesium.Color.WHITE,
        outlineWidth: 2.5,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
      },
    });

    // 2. Outer Halo / Pulse Ring
    this.registry.add('ring', {
      id: 'active_selection_ring',
      position: pos,
      point: {
        pixelSize: 26,
        color: markerColor.withAlpha(0.25),
        outlineColor: markerColor.withAlpha(0.85),
        outlineWidth: 1.5,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
      },
    });

    // 3. Label with name and formatted coordinates
    this.registry.add('label', {
      id: 'active_selection_label',
      position: pos,
      label: {
        text: `${name}\n${formattedCoords || formatCoordinates(latitude, longitude, 'decimal')}`,
        font: '600 12px Space Grotesk, sans-serif',
        style: Cesium.LabelStyle.FILL_AND_OUTLINE,
        fillColor: Cesium.Color.WHITE,
        outlineColor: Cesium.Color.BLACK,
        outlineWidth: 3,
        verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
        pixelOffset: new Cesium.Cartesian2(0, -22),
        distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 10000000),
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
      },
    });
  }

  clear(): void {
    this.registry.clear();
  }

  dispose(): void {
    this.registry.clear();
  }
}
