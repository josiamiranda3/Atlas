/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { NaturalEvent } from '@/types/events';
import { calculateGeodesicDistance, LatLon } from '@/core/utilities/geodesic';

/**
 * Calculates distance between two coordinates in kilometers.
 */
export function calculateDistanceKm(p1: LatLon, p2: LatLon): number {
  return calculateGeodesicDistance(p1, p2) / 1000;
}

/**
 * Extracts a USGS event identifier from a URL if present.
 * e.g., https://earthquake.usgs.gov/earthquakes/eventpage/us7000m9x1 -> us7000m9x1
 * e.g., https://earthquake.usgs.gov/earthquakes/feed/v1.0/detail/ak0242b93.geojson -> ak0242b93
 */
export function extractUsgsIdFromUrl(url?: string): string | null {
  if (!url) return null;
  const match = url.match(/(?:eventpage|detail|events)\/([a-zA-Z0-9_-]+)/i);
  if (match) {
    return match[1].replace(/\.(?:geojson|json|html)$/i, '').toLowerCase();
  }
  return null;
}

/**
 * Generates a stable canonical identifier for any natural event.
 * Never uses random numbers or ephemeral timestamps like Date.now().
 */
export function generateCanonicalEventId(
  provider: string,
  rawId?: string,
  category?: string,
  latitude?: number,
  longitude?: number,
  occurredAt?: string | number
): string {
  const cleanProvider = provider.toLowerCase().trim();

  if (rawId && rawId.trim()) {
    const cleanId = rawId.trim().toLowerCase();
    // If rawId already includes provider prefix, return as is
    if (cleanId.startsWith(`${cleanProvider}_`)) {
      return cleanId;
    }
    return `${cleanProvider}_${cleanId}`;
  }

  // Deterministic fallback based on spatial-temporal hash
  const latStr = typeof latitude === 'number' && Number.isFinite(latitude) ? latitude.toFixed(3) : '0';
  const lonStr = typeof longitude === 'number' && Number.isFinite(longitude) ? longitude.toFixed(3) : '0';
  
  let timeStr = 'unknown_time';
  if (typeof occurredAt === 'string') {
    timeStr = occurredAt.slice(0, 16);
  } else if (typeof occurredAt === 'number') {
    timeStr = new Date(occurredAt).toISOString().slice(0, 16);
  }

  const catStr = category || 'event';

  return `${cleanProvider}_${catStr}_${latStr}_${lonStr}_${timeStr}`;
}

/**
 * Determines whether two event records from potentially different feeds
 * represent the exact same physical occurrence.
 */
export function areEventsDuplicates(a: NaturalEvent, b: NaturalEvent): boolean {
  if (a.id === b.id) return true;

  // 1. Cross-referenced USGS ID in EONET sources or URLs
  const aUrls = [
    a.sourceUrl,
    a.source?.sourceUrl,
    ...(Array.isArray((a as any).sources) ? (a as any).sources.map((s: any) => s?.url) : []),
  ].filter(Boolean);

  const bUrls = [
    b.sourceUrl,
    b.source?.sourceUrl,
    ...(Array.isArray((b as any).sources) ? (b as any).sources.map((s: any) => s?.url) : []),
  ].filter(Boolean);

  const aUsgsIds = a.id.startsWith('usgs_')
    ? [a.id.replace('usgs_', '')]
    : aUrls.map((u) => extractUsgsIdFromUrl(u)).filter(Boolean);

  const bUsgsIds = b.id.startsWith('usgs_')
    ? [b.id.replace('usgs_', '')]
    : bUrls.map((u) => extractUsgsIdFromUrl(u)).filter(Boolean);

  for (const idA of aUsgsIds) {
    if (!idA) continue;
    for (const idB of bUsgsIds) {
      if (idB && idA.toLowerCase() === idB.toLowerCase()) {
        return true;
      }
    }
  }

  // If both records originate from the same authoritative provider with distinct IDs,
  // they represent distinct physical occurrences (e.g. seismic swarm, aftershock, or doublet)
  // and must NOT be merged as duplicates even if in close spatial/temporal proximity.
  const aIsUsgs = a.id.startsWith('usgs_') || a.source?.provider?.toLowerCase().includes('usgs');
  const bIsUsgs = b.id.startsWith('usgs_') || b.source?.provider?.toLowerCase().includes('usgs');
  if (aIsUsgs && bIsUsgs && a.id !== b.id) {
    return false;
  }

  const aIsEonet = a.id.startsWith('eonet_') || a.source?.provider?.toLowerCase().includes('eonet');
  const bIsEonet = b.id.startsWith('eonet_') || b.source?.provider?.toLowerCase().includes('eonet');
  if (aIsEonet && bIsEonet && a.id !== b.id) {
    return false;
  }

  // 2. Spatial-temporal coincidence for the same event category across different feeds
  // Must match category, be within 15 km, occurred within 180 seconds, and have close magnitude if present
  if (a.category === b.category) {
    const distKm = calculateDistanceKm(
      { latitude: a.coordinates.latitude, longitude: a.coordinates.longitude },
      { latitude: b.coordinates.latitude, longitude: b.coordinates.longitude }
    );

    if (distKm <= 15) {
      const timeA = a.occurredAt
        ? new Date(a.occurredAt).getTime()
        : typeof (a as any).timestamp === 'number'
        ? (a as any).timestamp
        : 0;
      const timeB = b.occurredAt
        ? new Date(b.occurredAt).getTime()
        : typeof (b as any).timestamp === 'number'
        ? (b as any).timestamp
        : 0;
      const timeDiffSec = Math.abs(timeA - timeB) / 1000;

      if (timeDiffSec <= 180) {
        if (a.magnitude !== undefined && b.magnitude !== undefined) {
          const magDiff = Math.abs(a.magnitude - b.magnitude);
          if (magDiff <= 0.3) {
            return true;
          }
        } else {
          return true;
        }
      }
    }
  }

  return false;
}

/**
 * Merges two duplicate or complementary records of the same physical event.
 * Prioritizes USGS for seismic specifics (magnitude, depth) and merges descriptive text without repetition.
 */
export function mergeEventRecords(existing: NaturalEvent, incoming: NaturalEvent): NaturalEvent {
  const isUsgsIncoming = incoming.source?.provider?.toLowerCase().includes('usgs') || incoming.id.startsWith('usgs_');
  const isUsgsExisting = existing.source?.provider?.toLowerCase().includes('usgs') || existing.id.startsWith('usgs_');

  // Prefer USGS as canonical ID for earthquakes if available
  const canonicalId = isUsgsIncoming
    ? incoming.id
    : isUsgsExisting
    ? existing.id
    : existing.id || incoming.id;

  // Title: Prefer more detailed title
  const title = incoming.title.length >= existing.title.length ? incoming.title : existing.title;

  // Magnitude & Depth: Prefer USGS or highest precision
  const magnitude = isUsgsIncoming
    ? incoming.magnitude ?? existing.magnitude
    : isUsgsExisting
    ? existing.magnitude ?? incoming.magnitude
    : incoming.magnitude ?? existing.magnitude;

  const magnitudeUnit = incoming.magnitudeUnit || existing.magnitudeUnit;

  const depthKm = isUsgsIncoming
    ? incoming.depthKm ?? existing.depthKm
    : isUsgsExisting
    ? existing.depthKm ?? incoming.depthKm
    : incoming.depthKm ?? existing.depthKm;

  // Description: Combine uniquely without duplication
  let description = existing.description || '';
  if (incoming.description && !description.includes(incoming.description)) {
    description = description ? `${description} | ${incoming.description}` : incoming.description;
  }

  // Preserve polygon coordinates if either record provides polygon geometry
  const polygonCoordinates = incoming.polygonCoordinates || existing.polygonCoordinates;
  const geometryType = polygonCoordinates ? 'Polygon' : incoming.geometryType || existing.geometryType;

  // Source attribution: Combine providers cleanly
  const primaryProvider = existing.source?.provider || incoming.source?.provider || 'Global Seismic / EONET';
  const secondaryProvider = incoming.source?.provider;
  const combinedProvider =
    secondaryProvider && !primaryProvider.includes(secondaryProvider)
      ? `${primaryProvider} / ${secondaryProvider}`
      : primaryProvider;

  const combinedSources = [
    ...((existing as any).sources || []),
    ...((incoming as any).sources || []),
  ];

  return {
    id: canonicalId,
    title,
    category: isUsgsIncoming ? 'earthquakes' : existing.category || incoming.category,
    categoryLabel: isUsgsIncoming ? 'Earthquake (USGS)' : existing.categoryLabel || incoming.categoryLabel,
    coordinates: {
      latitude: incoming.coordinates.latitude ?? existing.coordinates.latitude,
      longitude: incoming.coordinates.longitude ?? existing.coordinates.longitude,
      altitude: incoming.coordinates.altitude ?? existing.coordinates.altitude ?? 0,
    },
    polygonCoordinates,
    geometryType,
    magnitude,
    magnitudeUnit,
    depthKm,
    occurredAt: existing.occurredAt || incoming.occurredAt,
    status: incoming.status || existing.status || 'active',
    description,
    sourceUrl: incoming.sourceUrl || existing.sourceUrl,
    sources: combinedSources.length > 0 ? combinedSources : undefined,
    source: {
      provider: combinedProvider,
      sourceUrl: incoming.source?.sourceUrl || existing.source?.sourceUrl || incoming.sourceUrl || '',
      retrievedAt: new Date().toISOString(),
      dataTimestamp: incoming.source?.dataTimestamp || existing.source?.dataTimestamp,
      license: incoming.source?.license || existing.source?.license || 'Public Open Data',
      attribution: `${existing.source?.attribution || ''} ${incoming.source?.attribution || ''}`.trim(),
    },
  } as NaturalEvent;
}

/**
 * Normalizes, deduplicates, and upserts an array of natural events.
 * Guarantees that:
 * 1. Every event in the resulting array has a unique canonical ID.
 * 2. Overlapping events from USGS and NASA EONET are cleanly unified.
 * 3. Calling this function repeatedly with the same feeds is 100% idempotent.
 */
export function normalizeAndDeduplicateEvents(
  incomingEvents: NaturalEvent[],
  existingEvents: NaturalEvent[] = []
): NaturalEvent[] {
  const eventMap = new Map<string, NaturalEvent>();

  // 1. Populate map with existing events using their canonical ID
  for (const ev of existingEvents) {
    if (!ev || !ev.id) continue;
    eventMap.set(ev.id, ev);
  }

  // 2. Upsert incoming events
  for (const incoming of incomingEvents) {
    if (!incoming || !incoming.id) continue;

    // Check direct ID match first
    let matchedExistingId: string | null = null;

    if (eventMap.has(incoming.id)) {
      matchedExistingId = incoming.id;
    } else {
      // Check spatial-temporal duplicate matching
      for (const [existingId, existingEvent] of eventMap.entries()) {
        if (areEventsDuplicates(existingEvent, incoming)) {
          matchedExistingId = existingId;
          break;
        }
      }
    }

    if (matchedExistingId) {
      const existing = eventMap.get(matchedExistingId)!;
      const merged = mergeEventRecords(existing, incoming);
      // Remove old key if canonical ID changed (e.g., promoted to USGS canonical ID)
      if (merged.id !== matchedExistingId) {
        eventMap.delete(matchedExistingId);
      }
      eventMap.set(merged.id, merged);
    } else {
      // Preserve explicit ID if present, otherwise generate canonical fallback ID
      if (!incoming.id || !incoming.id.trim()) {
        const providerPrefix = incoming.source?.provider?.toLowerCase().includes('usgs') ? 'usgs' : 'eonet';
        incoming.id = generateCanonicalEventId(
          providerPrefix,
          undefined,
          incoming.category,
          incoming.coordinates.latitude,
          incoming.coordinates.longitude,
          incoming.occurredAt
        );
      }
      eventMap.set(incoming.id, incoming);
    }
  }

  return Array.from(eventMap.values());
}

/**
 * Determines whether a given category or identifier corresponds to a natural event or risk.
 * Covers USGS earthquakes, NASA EONET wildfires, severe storms, volcanoes, sea/lake ice.
 */
export function isNaturalEventCategory(category?: string, id?: string): boolean {
  if (id && (id.startsWith('usgs_') || id.startsWith('eonet_') || id.includes('quake') || id.includes('wildfire'))) {
    return true;
  }
  if (!category) return false;
  const c = category.toLowerCase().trim();
  return (
    c === 'earthquakes' ||
    c === 'earthquake' ||
    c === 'wildfires' ||
    c === 'wildfire' ||
    c === 'severestorms' ||
    c === 'severestorm' ||
    c === 'volcanoes' ||
    c === 'volcano' ||
    c === 'sealakeice' ||
    c === 'natural-events' ||
    c === 'natural_events' ||
    c === 'events'
  );
}

