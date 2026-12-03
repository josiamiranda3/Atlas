import * as Cesium from 'cesium';

/**
 * Safely converts radians to degrees.
 * Guards against undefined, null, NaN, and Infinity, preventing
 * Cesium's 'DeveloperError: radians is required'.
 */
export function safeToDegrees(radians: unknown, fallback: number = 0): number {
  if (typeof radians !== 'number' || !Number.isFinite(radians)) {
    return fallback;
  }
  try {
    return Cesium.Math.toDegrees(radians);
  } catch {
    return fallback;
  }
}

/**
 * Safely converts degrees to radians.
 * Guards against undefined, null, NaN, and Infinity.
 */
export function safeToRadians(degrees: unknown, fallback: number = 0): number {
  if (typeof degrees !== 'number' || !Number.isFinite(degrees)) {
    return fallback;
  }
  try {
    return Cesium.Math.toRadians(degrees);
  } catch {
    return fallback;
  }
}

/**
 * Validates whether latitude and longitude are valid finite WGS84 geographic numbers.
 */
export function isValidCoordinate(latitude: unknown, longitude: unknown): boolean {
  return (
    typeof latitude === 'number' &&
    Number.isFinite(latitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    typeof longitude === 'number' &&
    Number.isFinite(longitude) &&
    longitude >= -180 &&
    longitude <= 180
  );
}
