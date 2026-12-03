import { describe, it, expect } from 'vitest';
import { getWeatherDescription } from '../data-access/weather/openMeteoAdapter';
import { searchVerifiedLocations } from '../data-access/geography/naturalEarthData';
import { generateOrbitalTrack } from '../data-access/space/issAdapter';

describe('API Adapters & Normalization', () => {
  it('correctly maps WMO weather codes to human descriptions', () => {
    expect(getWeatherDescription(0)).toBe('Clear Sky');
    expect(getWeatherDescription(63)).toBe('Moderate Rain');
    expect(getWeatherDescription(71)).toBe('Snowfall');
    expect(getWeatherDescription(95)).toBe('Thunderstorm');
  });

  it('searches verified locations by name and continent', () => {
    const brazil = searchVerifiedLocations('Brazil');
    expect(brazil.length).toBeGreaterThan(0);
    expect(['BR', 'BRA']).toContain(brazil[0].countryCode);

    const everest = searchVerifiedLocations('Everest');
    expect(everest.length).toBeGreaterThan(0);
    expect(everest[0].category).toBe('mountain');
  });

  it('supports direct coordinate searches (lat, lon)', () => {
    const coords = searchVerifiedLocations('-15.7975, -47.8919');
    expect(coords.length).toBe(1);
    expect(coords[0].latitude).toBeCloseTo(-15.7975);
    expect(coords[0].longitude).toBeCloseTo(-47.8919);
  });

  it('generates orbital ground track points for ISS', () => {
    const track = generateOrbitalTrack(15.0, -45.0);
    expect(track.length).toBeGreaterThan(20);
    expect(track[0]).toHaveProperty('latitude');
    expect(track[0]).toHaveProperty('longitude');
  });
});
