import { useEffect, useRef, useState, RefObject } from 'react';
import * as Cesium from 'cesium';
import { useExplorerStore } from '@/stores/explorerStore';
import { usePreferencesStore } from '@/stores/preferencesStore';
import { createBaseOsmImageryProvider } from '../layers/ImageryLayer';
import {
  createBlueMarbleBaseProvider,
  disposeGibsProviderListeners,
} from '@/geo-engine/imagery/gibsImageryService';
import {
  checkWebGLSupport,
  configureCesiumIonToken,
  isViewerAlive,
} from '../utils/cesiumValidation';

export interface UseCesiumViewerResult {
  viewerRef: RefObject<Cesium.Viewer | null>;
  isViewerReady: boolean;
  webglSupported: boolean;
  initError: string | null;
}

/**
 * Initializes and manages the CesiumJS Viewer instance, WebGL capability probe,
 * base imagery configuration, HiDPI scaling, ResizeObserver, and safe destruction.
 */
export function useCesiumViewer(
  containerRef: RefObject<HTMLDivElement | null>
): UseCesiumViewerResult {
  const viewerRef = useRef<Cesium.Viewer | null>(null);
  const [isViewerReady, setIsViewerReady] = useState<boolean>(false);
  const [webglSupported, setWebglSupported] = useState<boolean>(true);
  const [initError, setInitError] = useState<string | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const { setCesiumLoaded, setCesiumError } = useExplorerStore.getState();

    try {
      configureCesiumIonToken();

      const webgl = checkWebGLSupport();
      if (!webgl.supported) {
        const reason = webgl.reason || 'WebGL is not supported or hardware acceleration is disabled.';
        setWebglSupported(false);
        setInitError(reason);
        setCesiumError(reason);
        return;
      }

      const {
        isDayNightLightingEnabled,
        isAtmosphereEnabled,
        isStarfieldEnabled,
      } = useExplorerStore.getState();
      const { graphicsQuality } = usePreferencesStore.getState();

      const blueMarbleBaseProvider = createBlueMarbleBaseProvider();
      const osmProvider = createBaseOsmImageryProvider();

      const viewer = new Cesium.Viewer(container, {
        baseLayerPicker: false,
        geocoder: false,
        homeButton: false,
        infoBox: false,
        sceneModePicker: false,
        selectionIndicator: false,
        timeline: false,
        navigationHelpButton: false,
        animation: false,
        fullscreenButton: false,
        vrButton: false,
        baseLayer: new Cesium.ImageryLayer(blueMarbleBaseProvider),
        terrainProvider: new Cesium.EllipsoidTerrainProvider(),
        scene3DOnly: false,
        shouldAnimate: true,
        requestRenderMode: graphicsQuality === 'powerSaver',
        maximumRenderTimeChange: 0.5,
      });

      // Layer independent OpenStreetMap cartography above the permanent Blue Marble base
      viewer.imageryLayers.addImageryProvider(osmProvider);

      // High-resolution display support for Retina / HiDPI screens
      viewer.resolutionScale = Math.min(window.devicePixelRatio || 1.0, 2.0);

      // Initial atmospheric, sky & progressive tile lifecycle configuration
      const scene = viewer.scene;
      viewer.camera.percentageChanged = 0.01;
      scene.globe.baseColor = Cesium.Color.fromCssColorString('#081324');
      scene.globe.enableLighting = isDayNightLightingEnabled;
      scene.globe.showGroundAtmosphere = isAtmosphereEnabled;
      scene.globe.atmosphereLightIntensity = 10.0;
      scene.globe.tileCacheSize = 600;
      scene.globe.preloadAncestors = true;
      scene.globe.preloadSiblings = false;
      scene.globe.loadingDescendantLimit = 20;
      scene.globe.maximumScreenSpaceError = 1.5;
      if (scene.skyAtmosphere) scene.skyAtmosphere.show = isAtmosphereEnabled;
      if (scene.skyBox) scene.skyBox.show = isStarfieldEnabled;
      if (scene.sun) scene.sun.show = true;
      if (scene.moon) scene.moon.show = true;

      // Anti-aliasing
      scene.postProcessStages.fxaa.enabled = graphicsQuality !== 'powerSaver';

      // Disable default double-click entity zoom so custom navigation handles it
      viewer.screenSpaceEventHandler.removeInputAction(
        Cesium.ScreenSpaceEventType.LEFT_DOUBLE_CLICK
      );

      viewerRef.current = viewer;
      setIsViewerReady(true);
      setCesiumLoaded(true);

      // ResizeObserver to adjust canvas on panel collapse and window resize
      const resizeObserver = new ResizeObserver(() => {
        if (isViewerAlive(viewerRef.current)) {
          viewerRef.current.resize();
        }
      });
      resizeObserver.observe(container);

      return () => {
        if (typeof resizeObserver?.disconnect === 'function') {
          resizeObserver.disconnect();
        }
        setIsViewerReady(false);
        setCesiumLoaded(false);
        disposeGibsProviderListeners(blueMarbleBaseProvider);
        if (isViewerAlive(viewerRef.current)) {
          viewerRef.current.destroy();
        }
        viewerRef.current = null;
      };
    } catch (err: unknown) {
      console.error('Cesium init error:', err);
      const msg = err instanceof Error ? err.message : 'Unknown Cesium initialization failure';
      setInitError(msg);
      setCesiumError(msg);
    }
  }, [containerRef]);

  return {
    viewerRef,
    isViewerReady,
    webglSupported,
    initError,
  };
}
