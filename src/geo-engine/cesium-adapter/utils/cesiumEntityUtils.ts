import * as Cesium from 'cesium';
import { isViewerAlive } from './cesiumValidation';
import { NaturalEvent } from '@/types/events';
import { OrbitalObject } from '@/data-access/space/issAdapter';
import { MarkerItem } from '@/stores/useMarkerStore';

export type PickedFeatureMetadata = {
  _naturalEvent?: NaturalEvent;
  _orbitalObject?: OrbitalObject;
  _markerItem?: MarkerItem;
  _locationFeature?: unknown;
};

/**
 * Safely attaches typed picking metadata to a Cesium Entity without polluting Zustand stores.
 */
export function attachEntityMetadata<K extends keyof PickedFeatureMetadata>(
  entity: Cesium.Entity,
  key: K,
  value: NonNullable<PickedFeatureMetadata[K]>
): void {
  (entity as unknown as PickedFeatureMetadata)[key] = value;
}

/**
 * Safely extracts typed picking metadata from a Cesium `scene.pick` result.
 */
export function getPickedEntityMetadata<K extends keyof PickedFeatureMetadata>(
  pickedObject: unknown,
  key: K
): PickedFeatureMetadata[K] | undefined {
  if (!Cesium.defined(pickedObject)) return undefined;
  const picked = pickedObject as { id?: PickedFeatureMetadata };
  if (!picked.id) return undefined;
  return picked.id[key];
}

/**
 * Encapsulates strict entity ownership for a single Cesium Entity Manager.
 * Guarantees a manager can only update or remove entities it created,
 * handles Viewer destruction safely, and prevents cross-manager entity deletion.
 */
export class ManagedEntityRegistry {
  private readonly viewer: Cesium.Viewer;
  private readonly ownedEntities = new Map<string, Cesium.Entity>();

  constructor(viewer: Cesium.Viewer) {
    this.viewer = viewer;
  }

  get size(): number {
    return this.ownedEntities.size;
  }

  has(key: string): boolean {
    return this.ownedEntities.has(key);
  }

  get(key: string): Cesium.Entity | undefined {
    return this.ownedEntities.get(key);
  }

  keys(): string[] {
    return Array.from(this.ownedEntities.keys());
  }

  /**
   * Adds an entity under `key`, replacing any previously owned entity with the same `key`
   * or pre-existing entity matching `options.id` inside the Viewer collection.
   */
  add(key: string, options: Cesium.Entity.ConstructorOptions): Cesium.Entity | null {
    if (!isViewerAlive(this.viewer)) return null;
    const entities = this.viewer.entities;

    // Remove previous entity owned under this registry key
    this.remove(key);

    // Guard against duplicate explicit IDs left over in the collection
    if (options.id && typeof entities.getById === 'function') {
      const existingById = entities.getById(options.id);
      if (existingById) {
        entities.remove(existingById);
      }
    }

    const entity = entities.add(options);
    this.ownedEntities.set(key, entity);
    return entity;
  }

  /**
   * Removes a single entity owned by this registry.
   */
  remove(key: string): boolean {
    const entity = this.ownedEntities.get(key);
    if (!entity) return false;

    this.ownedEntities.delete(key);
    if (isViewerAlive(this.viewer)) {
      const entities = this.viewer.entities;
      if (typeof entities.contains !== 'function' || entities.contains(entity)) {
        entities.remove(entity);
      }
    }
    return true;
  }

  /**
   * Removes only the entities owned by this registry, leaving other managers' entities untouched.
   */
  clear(): void {
    if (this.ownedEntities.size === 0) return;

    if (isViewerAlive(this.viewer)) {
      const entities = this.viewer.entities;
      this.ownedEntities.forEach((entity) => {
        if (typeof entities.contains !== 'function' || entities.contains(entity)) {
          entities.remove(entity);
        }
      });
    }
    this.ownedEntities.clear();
  }
}

/**
 * Computes a deterministic micro-dispersion offset (~130m ground distance)
 * for distinct events sharing identical coordinates so markers do not overlap destructively.
 */
export function computeCoincidentMicroOffset(
  latitude: number,
  longitude: number,
  collisionIndex: number
): { latitude: number; longitude: number } {
  if (collisionIndex <= 0) {
    return { latitude, longitude };
  }
  const angle = collisionIndex * ((2 * Math.PI) / 6);
  const microOffsetDegrees = 0.0012; // ~130 meters ground distance
  const cosLat = Math.max(0.1, Math.cos((latitude * Math.PI) / 180));
  return {
    latitude: latitude + microOffsetDegrees * Math.sin(angle),
    longitude: longitude + (microOffsetDegrees / cosLat) * Math.cos(angle),
  };
}
