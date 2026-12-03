import * as Cesium from 'cesium';
import { NaturalEvent, NaturalEventsFilter } from '@/types/events';
import {
  ManagedEntityRegistry,
  attachEntityMetadata,
  computeCoincidentMicroOffset,
} from '../utils/cesiumEntityUtils';
import { isFiniteLatLon } from '../utils/cesiumValidation';

/**
 * Manages the lifecycle of Natural Events & Risks entities on the Cesium Globe.
 * Owns event markers, selection highlight rings, and EONET polygon boundaries/fills.
 */
export class EventEntityManager {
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

  /**
   * Filters events, deduplicates canonical IDs, micro-disperses coincident coordinates,
   * and renders or updates all visible natural event entities.
   */
  update(
    events: NaturalEvent[],
    selectedEvent: NaturalEvent | null,
    filter: NaturalEventsFilter
  ): void {
    this.registry.clear();

    if (!events || events.length === 0) return;

    const filtered = events.filter((ev) => {
      if (filter.category !== 'all' && ev.category !== filter.category) return false;
      if (filter.minMagnitude && (ev.magnitude === undefined || ev.magnitude < filter.minMagnitude)) {
        return false;
      }
      if (
        filter.searchQuery &&
        !(ev.title || '').toLowerCase().includes(filter.searchQuery.toLowerCase())
      ) {
        return false;
      }
      return true;
    });

    const renderedCanonicalIds = new Set<string>();
    const coordUsageMap = new Map<string, number>();

    filtered.forEach((ev) => {
      if (!ev || !ev.id || renderedCanonicalIds.has(ev.id)) return;
      if (!isFiniteLatLon(ev.coordinates?.latitude, ev.coordinates?.longitude)) return;

      renderedCanonicalIds.add(ev.id);

      // Micro-dispersion for distinct events sharing identical coordinates
      const coordKey = `${ev.coordinates.latitude.toFixed(4)}_${ev.coordinates.longitude.toFixed(4)}`;
      const collisionIndex = coordUsageMap.get(coordKey) || 0;
      coordUsageMap.set(coordKey, collisionIndex + 1);

      const { latitude: renderLat, longitude: renderLon } = computeCoincidentMicroOffset(
        ev.coordinates.latitude,
        ev.coordinates.longitude,
        collisionIndex
      );

      let color = Cesium.Color.fromCssColorString('#EF5350'); // red default for earthquakes
      let pixelSize = 10;
      const isSelected = selectedEvent?.id === ev.id;
      const isEarthquake = ev.category === 'earthquakes';

      if (ev.category === 'wildfires') {
        color = Cesium.Color.fromCssColorString('#F5A623');
        pixelSize = 9;
      } else if (ev.category === 'severeStorms') {
        color = Cesium.Color.fromCssColorString('#36D6E8');
        pixelSize = 11;
      } else if (ev.category === 'volcanoes') {
        color = Cesium.Color.fromCssColorString('#E040FB');
        pixelSize = 10;
      } else if (ev.magnitude) {
        pixelSize = Math.max(9, Math.min(24, ev.magnitude * 2.8));
      }

      if (isSelected) {
        pixelSize = Math.max(pixelSize + 6, 18);
      }

      // 1. EONET Polygon geometry boundary and translucent fill
      if (
        ev.geometryType === 'Polygon' &&
        ev.polygonCoordinates &&
        ev.polygonCoordinates.length > 0
      ) {
        const ring = ev.polygonCoordinates[0];
        if (Array.isArray(ring) && ring.length >= 3) {
          const validCoords = ring.filter(
            (coord): coord is [number, number] =>
              Array.isArray(coord) && coord.length >= 2 && isFiniteLatLon(coord[1], coord[0])
          );
          if (validCoords.length >= 3) {
            const cartesianPositions = validCoords.map(([lon, lat]) =>
              Cesium.Cartesian3.fromDegrees(lon, lat)
            );

            const fillEntity = this.registry.add(`${ev.id}_fill`, {
              polygon: {
                hierarchy: new Cesium.PolygonHierarchy(cartesianPositions),
                material: color.withAlpha(0.2),
                outline: false,
              },
            });
            if (fillEntity) {
              attachEntityMetadata(fillEntity, '_naturalEvent', ev);
            }

            this.registry.add(`${ev.id}_border`, {
              polyline: {
                positions: cartesianPositions,
                width: isSelected ? 3.5 : 2.0,
                material: color.withAlpha(0.9),
                clampToGround: true,
              },
            });
          }
        }
      }

      // 2. Single highlight ring when event is selected (matching altitude 200m)
      if (isSelected) {
        const highlightRing = this.registry.add(`${ev.id}_highlight`, {
          id: `event_highlight_${ev.id}`,
          position: Cesium.Cartesian3.fromDegrees(renderLon, renderLat, 200),
          point: {
            pixelSize: pixelSize * 2.0,
            color: color.withAlpha(0.22),
            outlineColor: Cesium.Color.fromCssColorString('#00E5FF'),
            outlineWidth: 2.0,
            disableDepthTestDistance: Number.POSITIVE_INFINITY,
          },
        });
        if (highlightRing) {
          attachEntityMetadata(highlightRing, '_naturalEvent', ev);
        }
      }

      // 3. Formatted label
      const safeTitle = typeof ev.title === 'string' && ev.title.trim() ? ev.title : 'Natural Event';
      let labelText = safeTitle.length > 30 ? `${safeTitle.slice(0, 30)}...` : safeTitle;
      if (isEarthquake && ev.magnitude !== undefined) {
        const depthStr = ev.depthKm !== undefined ? ` · ${Math.round(ev.depthKm)}km` : '';
        labelText = `⚡ M${ev.magnitude.toFixed(1)}${depthStr}`;
      }

      const entity = this.registry.add(ev.id, {
        id: `event_marker_${ev.id}`,
        position: Cesium.Cartesian3.fromDegrees(renderLon, renderLat, 200),
        point: {
          pixelSize,
          color: color.withAlpha(isSelected ? 1.0 : 0.85),
          outlineColor: isSelected ? Cesium.Color.WHITE : Cesium.Color.WHITE.withAlpha(0.8),
          outlineWidth: isSelected ? 3.5 : 2,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        },
        label: {
          text: labelText,
          font: isSelected
            ? 'bold 11px JetBrains Mono, monospace'
            : '10px JetBrains Mono, monospace',
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          fillColor: isSelected ? Cesium.Color.fromCssColorString('#00E5FF') : Cesium.Color.WHITE,
          outlineColor: Cesium.Color.BLACK,
          outlineWidth: 3,
          verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
          pixelOffset: new Cesium.Cartesian2(0, -14),
          distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 10000000),
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        },
      });

      if (entity) {
        attachEntityMetadata(entity, '_naturalEvent', ev);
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
