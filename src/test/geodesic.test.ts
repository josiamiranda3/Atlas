import { describe, it, expect } from 'vitest';
import {
  calculateGeodesicDistance,
  calculateTotalPathDistance,
  calculatePolygonArea,
  formatCoordinates,
  formatDistance,
  formatArea,
} from '../core/utilities/geodesic';

describe('Geodesic & Geospatial Mathematics', () => {
  it('calculates great circle distance between London (51.5074, -0.1278) and Paris (48.8566, 2.3522)', () => {
    const london = { latitude: 51.5074, longitude: -0.1278 };
    const paris = { latitude: 48.8566, longitude: 2.3522 };

    const distanceMeters = calculateGeodesicDistance(london, paris);
    // Great circle distance between London and Paris is approx 343 km (340,000 - 350,000 m)
    expect(distanceMeters).toBeGreaterThan(340000);
    expect(distanceMeters).toBeLessThan(350000);
  });

  it('calculates total distance along a multi-point path', () => {
    const path = [
      { latitude: 0, longitude: 0 },
      { latitude: 0, longitude: 1 },
      { latitude: 0, longitude: 2 },
    ];
    const total = calculateTotalPathDistance(path);
    // 2 degrees along the equator: ~2 * 111.32 km = ~222,640 m
    expect(total).toBeGreaterThan(220000);
    expect(total).toBeLessThan(225000);
  });

  it('calculates spherical polygon area on WGS84 Earth', () => {
    // 1-degree equatorial triangle
    const triangle = [
      { latitude: 0, longitude: 0 },
      { latitude: 1, longitude: 0 },
      { latitude: 0, longitude: 1 },
    ];
    const area = calculatePolygonArea(triangle);
    expect(area).toBeGreaterThan(3000000000); // > 3,000 km²
  });

  it('formats decimal coordinates correctly with hemispheres', () => {
    const formatted = formatCoordinates(-15.7975, -47.8919, 'decimal');
    expect(formatted).toContain('15.7975° S');
    expect(formatted).toContain('47.8919° W');
  });

  it('formats distance in metric and imperial', () => {
    expect(formatDistance(500, 'metric')).toBe('500 m');
    expect(formatDistance(15000, 'metric')).toBe('15 km');
    expect(formatDistance(1609.34, 'imperial')).toContain('1 mi');
  });

  it('formats area in metric and imperial', () => {
    expect(formatArea(50000, 'metric')).toBe('50,000 m²');
    expect(formatArea(15000000, 'metric')).toBe('15 km²');
    expect(formatArea(4046.86, 'imperial')).toContain('acres');
  });
});
