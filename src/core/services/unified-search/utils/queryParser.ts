import { CountryRecord } from '@/types/geospatial';
import { CompositeQueryComponents } from '@/types/search';
import { GLOBAL_COUNTRIES, normalizeSearchToken } from '@/data-access/geography/countryDataset';
import { GLOBAL_ADMINISTRATIVE_REGIONS } from '@/data-access/geography/administrativeDataset';

export const COORDINATE_QUERY_REGEX = /^(-?\d+(\.\d+)?)[,\s]+(-?\d+(\.\d+)?)$/;

/**
 * Matches any country by ISO2, ISO3, English name, Portuguese name, or alias.
 */
export function findCountryByAnyToken(token: string): CountryRecord | undefined {
  if (!token) return undefined;
  const rawUpper = token.trim().toUpperCase();
  const norm = normalizeSearchToken(token);

  return GLOBAL_COUNTRIES.find((c) => {
    if (c.iso2.toUpperCase() === rawUpper || c.iso3.toUpperCase() === rawUpper) return true;
    if (normalizeSearchToken(c.name) === norm || normalizeSearchToken(c.namePt) === norm) return true;
    return c.aliases.some((a) => normalizeSearchToken(a) === norm);
  });
}

/**
 * Parses composite query strings like:
 * - "Rome, Italy" -> primary: "Rome", country: "Italy"
 * - "Salvador, Bahia, Brazil" -> primary: "Salvador", admin: "Bahia", country: "Brazil"
 * - "Tokyo, Japan" -> primary: "Tokyo", country: "Japan"
 * - "-15.7975, -47.8919" -> coordinate query
 */
export function parseCompositeQuery(query: string): CompositeQueryComponents {
  const trimmed = (query || '').trim();

  if (COORDINATE_QUERY_REGEX.test(trimmed)) {
    return {
      raw: trimmed,
      primaryToken: trimmed,
      isCoordinate: true,
    };
  }

  // Check if comma-delimited
  if (trimmed.includes(',')) {
    const parts = trimmed.split(',').map((p) => p.trim()).filter(Boolean);
    if (parts.length >= 3) {
      return {
        raw: trimmed,
        primaryToken: parts[0],
        adminToken: parts[1],
        countryToken: parts[2],
        isCoordinate: false,
      };
    } else if (parts.length === 2) {
      const first = parts[0];
      const second = parts[1];

      // Test if second part is a country or administrative region
      const matchedCountry = findCountryByAnyToken(second);
      if (matchedCountry) {
        return {
          raw: trimmed,
          primaryToken: first,
          countryToken: second,
          isCoordinate: false,
        };
      }

      const matchedAdmin = GLOBAL_ADMINISTRATIVE_REGIONS.find(
        (r) =>
          normalizeSearchToken(r.name) === normalizeSearchToken(second) ||
          r.code.toUpperCase() === second.toUpperCase()
      );
      if (matchedAdmin) {
        return {
          raw: trimmed,
          primaryToken: first,
          adminToken: second,
          countryToken: matchedAdmin.countryName,
          isCoordinate: false,
        };
      }

      return {
        raw: trimmed,
        primaryToken: first,
        countryToken: second,
        isCoordinate: false,
      };
    }
  }

  return {
    raw: trimmed,
    primaryToken: trimmed,
    isCoordinate: false,
  };
}
