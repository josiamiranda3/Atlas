// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, act, waitFor } from '@testing-library/react';
import axios from 'axios';
import { searchOpenMeteoLocations } from '../data-access/weather/openMeteoAdapter';
import { searchGeographic } from '../core/services/unifiedSearchService';
import * as unifiedSearchModule from '../core/services/unified-search/unifiedSearchService';
import * as openMeteoAdapter from '../data-access/weather/openMeteoAdapter';
import { SearchModal } from '../components/panels/SearchModal';
import { LayerManagerDrawer } from '../components/panels/LayerManagerDrawer';
import { QuickFlyModal } from '../components/panels/QuickFlyModal';
import { TopNavBar } from '../components/navigation/TopNavBar';
import { useLocationStore } from '../stores/locationStore';
import { useLayersStore } from '../stores/layersStore';
import { usePreferencesStore } from '../stores/preferencesStore';
import { UnifiedSearchOutput } from '../types/search';

describe('ATLAS EARTH — Phase 5: Architecture Review Regression & Cancellation Safety', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    usePreferencesStore.setState({ language: 'en' });
    useLocationStore.setState({
      isSearchModalOpen: false,
      isQuickFlyOpen: false,
      isContextPanelOpen: false,
      selectedLocation: null,
      selectedCountry: null,
    });
    useLayersStore.setState({ isLayerDrawerOpen: false });
  });

  afterEach(() => {
    vi.useRealTimers();
    cleanup();
  });

  it('forwards AbortSignal in searchOpenMeteoLocations and resolves [] cleanly on cancel/AbortError', async () => {
    const controller = new AbortController();
    const cancelErr = new axios.CanceledError('aborted');
    const getSpy = vi.spyOn(axios, 'get').mockRejectedValueOnce(cancelErr);
    const consoleErrSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const res = await searchOpenMeteoLocations('Salvador', controller.signal);

    expect(getSpy).toHaveBeenCalledWith(
      expect.stringContaining('geocoding-api.open-meteo.com'),
      expect.objectContaining({ signal: controller.signal })
    );
    expect(res).toEqual([]);
    expect(consoleErrSpy).not.toHaveBeenCalled();

    // Also verify DOMException AbortError handling
    getSpy.mockRejectedValueOnce(new DOMException('Aborted', 'AbortError'));
    const abortRes = await searchOpenMeteoLocations('Tokyo', controller.signal);
    expect(abortRes).toEqual([]);
    expect(consoleErrSpy).not.toHaveBeenCalled();
  });

  it('aborts searchGeographic cleanly when signal is pre-aborted or aborted mid-flight', async () => {
    const preAborted = new AbortController();
    preAborted.abort();

    const preRes = await searchGeographic('Brazil', { signal: preAborted.signal });
    expect(preRes.results).toEqual([]);
    expect(preRes.totalFound).toBe(0);

    const midController = new AbortController();
    vi.spyOn(openMeteoAdapter, 'searchOpenMeteoLocations').mockImplementation(async (_q, sig) => {
      midController.abort();
      expect(sig?.aborted).toBe(true);
      return [
        {
          id: 99,
          name: 'Rome',
          latitude: 41.89,
          longitude: 12.51,
          country: 'Italy',
          country_code: 'IT',
        },
      ];
    });

    const midRes = await searchGeographic('Rome', { signal: midController.signal });
    expect(midRes.results).toEqual([]);
    expect(midRes.totalFound).toBe(0);
  });

  it('aborts stale SearchModal requests when typing rapidly and prevents stale overwrite', async () => {
    let resolveFirst!: (val: UnifiedSearchOutput) => void;
    let firstSignal: AbortSignal | undefined;
    let secondSignal: AbortSignal | undefined;

    const searchSpy = vi
      .spyOn(unifiedSearchModule, 'searchGeographic')
      .mockImplementationOnce((_q, opts) => {
        firstSignal = opts?.signal;
        return new Promise<UnifiedSearchOutput>((resolve) => {
          resolveFirst = resolve;
        });
      })
      .mockImplementationOnce(async (_q, opts) => {
        secondSignal = opts?.signal;
        return {
          results: [
            {
              id: 'om_city_tokyo',
              name: 'Tokyo',
              displayName: 'Tokyo, Japan',
              type: 'city',
              latitude: 35.6762,
              longitude: 139.6503,
              countryCode: 'JP',
              countryName: 'Japan',
              score: 95,
              source: { provider: 'Test', sourceUrl: 'https://test', retrievedAt: '' },
            },
          ],
          queryComponents: { raw: 'Tokyo', primaryToken: 'Tokyo', isCoordinate: false },
          totalFound: 1,
        };
      });

    useLocationStore.setState({ isSearchModalOpen: true });
    render(<SearchModal />);

    const input = screen.getByPlaceholderText(/Search countries, cities/i);

    // Trigger first query ("Rome") and wait for 200ms debounce to fire
    fireEvent.change(input, { target: { value: 'Rome' } });
    await waitFor(() => expect(searchSpy).toHaveBeenCalledTimes(1));
    expect(firstSignal?.aborted).toBe(false);

    // Change input to "Tokyo" — cleanup must abort firstSignal immediately
    fireEvent.change(input, { target: { value: 'Tokyo' } });
    expect(firstSignal?.aborted).toBe(true);

    // Wait for second query ("Tokyo") debounce to complete
    await waitFor(() => expect(screen.getByText('Tokyo, Japan')).toBeInTheDocument());
    expect(secondSignal?.aborted).toBe(false);

    // Now resolve the stale first request late — stale results must NOT appear
    await act(async () => {
      resolveFirst({
        results: [
          {
            id: 'om_city_rome',
            name: 'Rome',
            displayName: 'Rome, Italy',
            type: 'city',
            latitude: 41.89,
            longitude: 12.51,
            countryCode: 'IT',
            countryName: 'Italy',
            score: 95,
            source: { provider: 'Test', sourceUrl: 'https://test', retrievedAt: '' },
          },
        ],
        queryComponents: { raw: 'Rome', primaryToken: 'Rome', isCoordinate: false },
        totalFound: 1,
      });
    });

    expect(screen.getByText('Tokyo, Japan')).toBeInTheDocument();
    expect(screen.queryByText('Rome, Italy')).not.toBeInTheDocument();
  });

  it('aborts active SearchModal signal cleanly when modal closes', async () => {
    let capturedSignal: AbortSignal | undefined;
    vi.spyOn(unifiedSearchModule, 'searchGeographic').mockImplementation((_q, opts) => {
      capturedSignal = opts?.signal;
      return new Promise(() => {});
    });

    useLocationStore.setState({ isSearchModalOpen: true });
    render(<SearchModal />);

    const input = screen.getByPlaceholderText(/Search countries, cities/i);
    fireEvent.change(input, { target: { value: 'Paris' } });

    await waitFor(() => expect(capturedSignal).toBeDefined());
    expect(capturedSignal?.aborted).toBe(false);

    act(() => {
      useLocationStore.setState({ isSearchModalOpen: false });
    });

    expect(capturedSignal?.aborted).toBe(true);
  });

  it('renders TopNavBar, LayerManagerDrawer, and QuickFlyModal cleanly after unused import cleanup', () => {
    const onOpenSettings = vi.fn();
    useLayersStore.setState({ isLayerDrawerOpen: true });
    useLocationStore.setState({ isQuickFlyOpen: true });

    render(
      <>
        <TopNavBar onOpenSettings={onOpenSettings} />
        <LayerManagerDrawer />
        <QuickFlyModal />
      </>
    );

    expect(screen.getByText('ATLAS EARTH')).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Geographic Layer Manager' })).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Quick Fly Navigation' })).toBeInTheDocument();
  });
});
